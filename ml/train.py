import json, numpy as np, lightgbm as lgb
from sklearn.metrics import ndcg_score
from ml.features import build_features, FEATURE_NAMES

d = json.load(open("ml/dataset.json", encoding="utf-8"))
cvs = {c["id"]: c for c in d["cvs"]}; jobs = {j["id"]: j for j in d["jobs"]}
train_jobs = {j for j in jobs if int(j[3:]) < 50}
rng = np.random.default_rng(0)
cv_ids = list(cvs)
test_cvs = set(rng.choice(cv_ids, len(cv_ids) // 5, replace=False))

def build(is_test):
    X, y, g = [], [], []
    for cid in cv_ids:
        if (cid in test_cvs) != is_test:
            continue
        ps = [p for p in d["pairs"] if p["cv"] == cid and p["job"] in train_jobs]
        X.append(build_features([(cvs[cid], jobs[p["job"]]) for p in ps]))
        y += [p["label"] for p in ps]; g.append(len(ps))
    return np.vstack(X), np.array(y), g

Xtr, ytr, gtr = build(False); Xte, yte, gte = build(True)
ranker = lgb.LGBMRanker(n_estimators=250, learning_rate=0.05, num_leaves=15, random_state=0, verbose=-1)
ranker.fit(Xtr, ytr, group=gtr)

def evaluate(scores, y, groups, k=5):
    nd, pr, i = [], [], 0
    for n in groups:
        yy, ss = y[i:i + n], scores[i:i + n]
        if yy.max() > 0:
            nd.append(ndcg_score([yy], [ss], k=k))
        pr.append(np.mean(yy[np.argsort(-ss)[:k]] == 2)); i += n
    return np.mean(nd), np.mean(pr)

rules = lambda X: .5 * X[:, 1] + .2 * X[:, 5] + .15 * X[:, 4] + .15 * X[:, 7]
rows = {"Hasard": np.random.default_rng(1).random(len(yte)), "Similarité texte seule": Xte[:, 0],
        "Règles (poids fixes)": rules(Xte), "Modèle appris (LightGBM)": ranker.predict(Xte)}
print(f"train: {len(ytr)} paires / test: {len(yte)} paires")
print(f"{'Méthode':28s} nDCG@5   precision@5")
for name, s in rows.items():
    nd, pr = evaluate(s, yte, gte); print(f"{name:28s} {nd:.3f}    {pr:.3f}")
print("\nImportance des variables :")
for n, imp in sorted(zip(FEATURE_NAMES, ranker.feature_importances_), key=lambda t: -t[1]):
    print(f"  {n:26s} {imp}")
ranker.booster_.save_model("ml/ranker.txt"); print("\nModèle sauvegardé : ml/ranker.txt")

import json, sys
import numpy as np
import lightgbm as lgb
from sklearn.metrics import ndcg_score
from sklearn.model_selection import KFold
from ml.features import build_features

SHUFFLE = "--shuffle" in sys.argv
d = json.load(open("ml/dataset.json", encoding="utf-8"))
cvs = {c["id"]: c for c in d["cvs"]}
jobs = {j["id"]: j for j in d["jobs"]}
train_jobs = [j for j in jobs if int(j[3:]) < 50]
label = {(p["cv"], p["job"]): p["label"] for p in d["pairs"]}
cv_ids = sorted(cvs)

blocks = {}
for cid in cv_ids:
    X = build_features([(cvs[cid], jobs[j]) for j in train_jobs])
    blocks[cid] = (X, np.array([label[(cid, j)] for j in train_jobs]))

rules = lambda X: .5 * X[:, 1] + .2 * X[:, 5] + .15 * X[:, 4] + .15 * X[:, 7]

def mean_ndcg(ids, scorer):
    vals = [ndcg_score([blocks[c][1]], [scorer(blocks[c][0])], k=5)
            for c in ids if blocks[c][1].max() > 0]
    return float(np.mean(vals))

rng = np.random.default_rng(0)
res = {"Modèle": [], "Règles": [], "Similarité seule": [], "Hasard": []}
for tr, te in KFold(5, shuffle=True, random_state=0).split(cv_ids):
    tr_ids, te_ids = [cv_ids[i] for i in tr], [cv_ids[i] for i in te]
    Xtr = np.vstack([blocks[c][0] for c in tr_ids])
    ytr = np.concatenate([blocks[c][1] for c in tr_ids])
    if SHUFFLE:
        ytr = rng.permutation(ytr)
    ranker = lgb.LGBMRanker(n_estimators=250, learning_rate=0.05, num_leaves=15,
                            random_state=0, verbose=-1)
    ranker.fit(Xtr, ytr, group=[len(train_jobs)] * len(tr_ids))
    res["Modèle"].append(mean_ndcg(te_ids, ranker.predict))
    res["Règles"].append(mean_ndcg(te_ids, rules))
    res["Similarité seule"].append(mean_ndcg(te_ids, lambda X: X[:, 0]))
    res["Hasard"].append(mean_ndcg(te_ids, lambda X: rng.random(len(X))))

print("Étiquettes MÉLANGÉES (test de fuite)" if SHUFFLE else "Validation croisée 5 plis")
for name, v in res.items():
    print(f"{name:18s} nDCG@5 = {np.mean(v):.3f} ± {np.std(v):.3f}")
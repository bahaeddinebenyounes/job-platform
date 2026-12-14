import threading
from collections import OrderedDict

import numpy as np

FEATURE_NAMES = ["similarite", "couverture_competences", "nb_communes", "nb_manquantes",
                 "meme_metier", "ratio_experience", "ecart_experience", "lieu_ok"]

_model, _mode = None, None
_load_lock = threading.Lock()    # une seule initialisation du modèle
_encode_lock = threading.Lock()  # un seul encodage à la fois (calcul CPU, cache partagé)

_CACHE_MAX = 5000
_cache: "OrderedDict[tuple, np.ndarray]" = OrderedDict()


def _load():
    """Embeddings multilingues si le modèle est téléchargeable, sinon TF-IDF (repli hors ligne)."""
    global _model, _mode
    if _mode:
        return
    with _load_lock:
        if _mode:  # un autre thread l'a chargé pendant l'attente
            return
        try:
            from sentence_transformers import SentenceTransformer
            _model = SentenceTransformer("intfloat/multilingual-e5-small")
            _mode = "e5"
        except Exception as exc:
            print(f"[features] e5 indisponible ({exc}), repli sur TF-IDF")
            _mode = "tfidf"
        print(f"[features] similarité sémantique : {_mode}")


def _cache_get(key):
    value = _cache.get(key)
    if value is not None:
        _cache.move_to_end(key)
    return value


def _cache_put(key, value):
    _cache[key] = value
    _cache.move_to_end(key)
    while len(_cache) > _CACHE_MAX:
        _cache.popitem(last=False)


def similarities(cv_texts, job_texts):
    _load()
    if _mode == "e5":
        with _encode_lock:
            def enc(texts, prefix):
                keys = [(prefix, t[:2000]) for t in texts]
                found, missing = {}, []
                for k in dict.fromkeys(keys):  # sans doublons, ordre conservé
                    v = _cache_get(k)
                    if v is None:
                        missing.append(k)
                    else:
                        found[k] = v
                if missing:
                    vecs = _model.encode([f"{p}: {t}" for p, t in missing],
                                         normalize_embeddings=True, batch_size=32)
                    for k, v in zip(missing, vecs):
                        _cache_put(k, v)
                        found[k] = v
                return np.array([found[k] for k in keys])

            return (enc(cv_texts, "passage") * enc(job_texts, "query")).sum(axis=1)

    from sklearn.feature_extraction.text import TfidfVectorizer
    v = TfidfVectorizer(sublinear_tf=True, strip_accents="unicode").fit(list(cv_texts) + list(job_texts))
    A, B = v.transform(cv_texts), v.transform(job_texts)
    return np.asarray(A.multiply(B).sum(axis=1)).ravel()


def build_features(pairs):
    sim = similarities([(c.get("text") or "") for c, _ in pairs],
                       [(j.get("text") or "") for _, j in pairs])
    X = []
    for i, (c, j) in enumerate(pairs):
        have = {s.lower() for s in (c.get("skills") or [])}
        need = [s.lower() for s in (j.get("skills") or [])]
        common = [s for s in need if s in have]
        miny, years = j.get("min_years") or 0, c.get("years") or 0
        job_city = j.get("city")
        X.append([float(sim[i]),
                  len(common) / len(need) if need else 0.5,
                  len(common), len(need) - len(common),
                  float(bool(j.get("prof")) and j.get("prof") == c.get("prof")),
                  min(1.0, years / miny) if miny else 1.0,
                  years - miny,
                  # offre en télétravail, sans lieu précisé, ou même ville
                  float(bool(j.get("remote")) or not job_city or job_city == c.get("city"))])
    return np.array(X)
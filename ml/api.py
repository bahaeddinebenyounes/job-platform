import os
import lightgbm as lgb
from ml import features

features._load()  # charge e5 une seule fois, au démarrage
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel
from ml.features import build_features

app = FastAPI()
booster = lgb.Booster(model_file="ml/ranker.txt")
TOKEN = os.environ.get("ML_TOKEN", "dev-token")

class Item(BaseModel):
    cv: dict
    job: dict

class Req(BaseModel):
    pairs: list[Item]

@app.get("/health")
def health():
    return {"ok": True, "model": "lgbm-ranker-v1"}

@app.post("/rank")
def rank(req: Req, x_ml_token: str = Header(default="")):
    if x_ml_token != TOKEN:
        raise HTTPException(401)
    if not req.pairs or len(req.pairs) > 500:
        raise HTTPException(400, "1 à 500 paires")
    X = build_features([(p.cv, p.job) for p in req.pairs])
    return {"model": "lgbm-ranker-v1", "scores": booster.predict(X).tolist()}
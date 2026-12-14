import lightgbm as lgb
from ml.features import build_features

booster = lgb.Booster(model_file="ml/ranker.txt")

def score(cv, job):
    return float(booster.predict(build_features([(cv, job)]))[0])

cv = {"text": "Développeur front-end. React, Node.js, TypeScript, PostgreSQL, Docker.",
      "skills": ["React", "Node.js", "TypeScript", "PostgreSQL", "Docker"],
      "years": 12, "city": "Sfax", "prof": "web-developer"}
job = lambda **kw: {**{"text": "Développeur web. Compétences : React, Node.js, PostgreSQL.",
                       "skills": ["React", "Node.js", "PostgreSQL"], "min_years": 3,
                       "city": "Sfax", "remote": False, "prof": "web-developer"}, **kw}

tests = [
    ("Plus de compétences communes → meilleur score",
     score(cv, job()) > score(cv, job(skills=["Java", "Spring Boot", "Oracle"]))),
    ("Même métier > autre métier",
     score(cv, job()) > score(cv, job(prof="accountant", text="Comptable. Excel, Sage.",
                                      skills=["Excel", "Sage"]))),
    ("Même ville ≥ ville différente",
     score(cv, job()) >= score(cv, job(city="Bizerte"))),
    ("Profil sous-qualifié < profil qualifié",
     score({**cv, "years": 0}, job(min_years=5)) < score(cv, job(min_years=5))),
    ("Offre adaptée > stage, pour un candidat de 12 ans",
     score(cv, job()) > score(cv, job(title="Stage", min_years=0, skills=["HTML", "CSS"],
                                      text="Stagiaire développeur web. HTML, CSS."))),
]
ok = 0
for name, passed in tests:
    ok += passed
    print(("OK   " if passed else "ÉCHEC"), name)
print(f"\n{ok}/{len(tests)} tests réussis")
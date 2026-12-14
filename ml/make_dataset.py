import json, random, pdfplumber
random.seed(7)
truth = json.load(open("ml/cv_truth.json", encoding="utf-8"))
PROFILES = {
  "web-developer": (["Développeur web", "Développeur full stack", "Développeur front-end"],
                    ["React", "TypeScript", "Node.js", "PostgreSQL", "Next.js", "Docker", "Git"]),
  "graphic-designer": (["Designer graphique", "Designer UI/UX"],
                       ["Figma", "Photoshop", "Illustrator", "UI design", "Branding"]),
  "accountant": (["Comptable", "Assistant comptable"],
                 ["Excel", "Comptabilité", "Fiscalité", "Sage", "Paie"]),
  "electrician": (["Électricien bâtiment", "Technicien électricien"],
                  ["Installation électrique", "Câblage", "Lecture de schémas", "Dépannage"]),
}
CITIES = ["Tunis", "Nabeul", "Sousse", "Sfax", "Bizerte", "Hammamet"]

def pdf_text(cid):
    with pdfplumber.open(f"ml/cvs/{cid}.pdf") as pdf:
        return "\n".join(p.extract_text() or "" for p in pdf.pages)

cvs = [{"id": t["id"], "prof": t["profession"], "city": t["city"], "years": t["years"],
        "skills": t["skills"], "text": pdf_text(t["id"])} for t in truth]
jobs = []
for i in range(60):
    prof = random.choice(list(PROFILES)); titles, skills = PROFILES[prof]
    sk = random.sample(skills, k=random.randint(2, min(4, len(skills))))
    miny, city, remote = random.choice([0, 1, 2, 3, 5]), random.choice(CITIES), random.random() < .2
    jobs.append({"id": f"job{i:03d}", "prof": prof, "skills": sk, "min_years": miny, "city": city,
                 "remote": remote,
                 "text": f"{random.choice(titles)} à {city}. {miny} ans d'expérience minimum. "
                         f"Compétences requises : {', '.join(sk)}."})

def recruiter(c, j):
    if c["prof"] != j["prof"]:
        return 1 if random.random() < .03 else 0
    cover = len(set(c["skills"]) & set(j["skills"])) / len(j["skills"])
    s = 0.55 * cover
    s += 0.25 if c["years"] >= j["min_years"] else -0.1 * (j["min_years"] - c["years"])
    s += 0.12 if (j["remote"] or c["city"] == j["city"]) else 0
    s -= 0.1 if c["years"] > j["min_years"] + 6 else 0
    s += random.gauss(0, 0.07)
    return 2 if s >= .8 else 1 if s >= .45 else 0

pairs = [{"cv": c["id"], "job": j["id"], "label": recruiter(c, j)} for c in cvs for j in jobs]
json.dump({"cvs": cvs, "jobs": jobs, "pairs": pairs}, open("ml/dataset.json", "w", encoding="utf-8"), ensure_ascii=False)
held = [j["id"] for j in jobs[50:]]
rows = [f"{c['id']},{jid}," for jid in held for c in random.sample(cvs, 20)]
open("ml/to_annotate.csv", "w", encoding="utf-8").write("cv,job,label_humain\n" + "\n".join(rows))
print(len(cvs), "CV,", len(jobs), "offres,", len(pairs), "paires ; 200 paires à annoter")

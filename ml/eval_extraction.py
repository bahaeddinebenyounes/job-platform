import json, pdfplumber, re

truth = json.load(open("ml/cv_truth.json", encoding="utf-8"))
SKILLS = ["React","TypeScript","Node.js","PostgreSQL","Next.js","Docker","Git","Figma","Photoshop","Illustrator",
          "UI design","Branding","Excel","Comptabilité","Fiscalité","Sage","Paie","Installation électrique",
          "Câblage","Lecture de schémas","Dépannage"]

def text_of(path):
    with pdfplumber.open(path) as pdf:
        return "\n".join(p.extract_text() or "" for p in pdf.pages)

def extract_skills(t):
    low = t.lower()
    return {s for s in SKILLS if re.search(rf"(?<!\w){re.escape(s.lower())}(?!\w)", low)}

tp = fp = fn = 0
for c in truth:
    pred, gold = extract_skills(text_of(f"ml/cvs/{c['id']}.pdf")), set(c["skills"])
    tp += len(pred & gold); fp += len(pred - gold); fn += len(gold - pred)
p, r = tp / (tp + fp), tp / (tp + fn)
print(f"Compétences : précision {p:.2%}, rappel {r:.2%}, F1 {2*p*r/(p+r):.2%}")
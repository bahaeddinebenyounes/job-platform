import json, random, os
from faker import Faker
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer

random.seed(42)
fake = Faker("fr_FR")
Faker.seed(42)
OUT = "ml/cvs"
os.makedirs(OUT, exist_ok=True)

CITIES = ["Tunis", "Nabeul", "Sousse", "Sfax", "Bizerte", "Hammamet"]

PROFILES = {
    "web-developer": {
        "titles": ["Développeur web", "Développeur front-end", "Développeur full stack"],
        "skills": ["React", "TypeScript", "Node.js", "PostgreSQL", "Next.js", "Docker", "Git"],
        "tasks": ["Développement d'applications web", "Mise en place d'API REST", "Intégration de maquettes",
                  "Optimisation des performances"],
        "degrees": ["Licence en informatique", "Master en génie logiciel", "Diplôme d'ingénieur en informatique"],
    },
    "graphic-designer": {
        "titles": ["Designer graphique", "Designer UI/UX"],
        "skills": ["Figma", "Photoshop", "Illustrator", "UI design", "Branding"],
        "tasks": ["Création d'identités visuelles", "Conception de maquettes", "Réalisation de supports print"],
        "degrees": ["Licence en design graphique", "Master en design numérique"],
    },
    "accountant": {
        "titles": ["Comptable", "Assistant comptable"],
        "skills": ["Excel", "Comptabilité", "Fiscalité", "Sage", "Paie"],
        "tasks": ["Tenue de la comptabilité générale", "Déclarations fiscales", "Rapprochements bancaires"],
        "degrees": ["Licence en comptabilité", "Master en finance"],
    },
    "electrician": {
        "titles": ["Électricien bâtiment", "Technicien électricien"],
        "skills": ["Installation électrique", "Câblage", "Lecture de schémas", "Dépannage"],
        "tasks": ["Installation de tableaux électriques", "Maintenance d'installations", "Mise aux normes"],
        "degrees": ["Brevet de technicien en électricité", "Diplôme de technicien supérieur"],
    },
}
COMPANIES = ["Sotetel Services", "Tunisie Digital", "Atlas Conseil", "Maghreb Soft", "Cap Bon Industries", "Medina Tech"]

styles = getSampleStyleSheet()

def build_pdf(path, cv, layout):
    accent = random.choice([colors.HexColor("#0F6E56"), colors.HexColor("#1F4E8C"), colors.HexColor("#333333")])
    h1 = ParagraphStyle("h1", parent=styles["Title"], textColor=accent, fontSize=22, alignment=0)
    h2 = ParagraphStyle("h2", parent=styles["Heading2"], textColor=accent, fontSize=13)
    body = styles["BodyText"]
    doc = SimpleDocTemplate(path, pagesize=A4, leftMargin=45, rightMargin=45, topMargin=45, bottomMargin=45)
    S = []
    S.append(Paragraph(cv["name"], h1))
    S.append(Paragraph(f"{cv['title']} · {cv['city']} · {cv['email']} · {cv['phone']}", body))
    S.append(Spacer(1, 10))
    S.append(Paragraph("Profil" if cv["lang"] == "fr" else "Profile", h2))
    S.append(Paragraph(cv["summary"], body))
    S.append(Paragraph("Compétences" if cv["lang"] == "fr" else "Skills", h2))
    S.append(Paragraph(" • ".join(cv["skills"]) if layout == "inline"
                       else "<br/>".join("• " + s for s in cv["skills"]), body))
    S.append(Paragraph("Expérience professionnelle" if cv["lang"] == "fr" else "Experience", h2))
    for e in cv["experiences"]:
        S.append(Paragraph(f"<b>{e['role']}</b>, {e['company']} ({e['start']} - {e['end']})", body))
        S.append(Paragraph(e["task"], body))
    S.append(Paragraph("Formation" if cv["lang"] == "fr" else "Education", h2))
    S.append(Paragraph(f"{cv['degree']} ({cv['grad_year']})", body))
    S.append(Paragraph("Langues" if cv["lang"] == "fr" else "Languages", h2))
    S.append(Paragraph(", ".join(cv["languages"]), body))
    doc.build(S)

def make_cv(i):
    prof = random.choice(list(PROFILES))
    p = PROFILES[prof]
    lang = random.choices(["fr", "en"], weights=[0.8, 0.2])[0]
    years = random.choice([0, 1, 2, 3, 4, 5, 6, 8, 10, 12])
    skills = random.sample(p["skills"], k=random.randint(2, len(p["skills"])))
    end_year = 2026
    exps, cursor = [], end_year
    remaining = years
    while remaining > 0:
        d = min(remaining, random.randint(1, 4))
        exps.append({"role": random.choice(p["titles"]), "company": random.choice(COMPANIES),
                     "start": cursor - d, "end": cursor if cursor != end_year else "Présent",
                     "task": random.choice(p["tasks"]) + "."})
        cursor -= d
        remaining -= d
    city = random.choice(CITIES)
    title = random.choice(p["titles"])
    summary = (f"{title} avec {years} ans d'expérience, basé à {city}." if lang == "fr"
               else f"{title} with {years} years of experience, based in {city}.")
    langs = ["Français (courant)", "Arabe (langue maternelle)"] + (["Anglais (B2)"] if random.random() < 0.7 else [])
    return {
        "id": f"cv{i:03d}", "name": fake.name(), "email": f"candidat{i:03d}@example.com",
        "phone": f"+216 {random.randint(20,99)} {random.randint(100,999)} {random.randint(100,999)}",
        "profession": prof, "title": title, "city": city, "years": years, "skills": skills,
        "degree": random.choice(p["degrees"]), "grad_year": end_year - years - random.randint(0, 2),
        "languages": langs, "lang": lang, "summary": summary, "experiences": exps,
    }

N = 120
truth = []
for i in range(N):
    cv = make_cv(i)
    build_pdf(f"{OUT}/{cv['id']}.pdf", cv, random.choice(["inline", "list"]))
    truth.append({k: cv[k] for k in ("id", "profession", "city", "years", "skills", "degree", "languages")})

json.dump(truth, open("ml/cv_truth.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"{N} CV PDF générés dans {OUT}/, vérité terrain dans ml/cv_truth.json")
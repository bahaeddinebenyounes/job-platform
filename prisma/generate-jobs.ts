import { prisma } from "../src/lib/prisma";

// Mention ajoutée à la fin de chaque description pour reconnaître les offres de test.
const MARK = " [offre de test]";
const CITIES = ["Tunis", "Nabeul", "Sousse", "Sfax", "Bizerte", "Hammamet"];
const MODES = ["ONSITE", "HYBRID", "REMOTE"]; // ADAPTER : valeurs de l'enum workMode

type Level = { label: string; years: number | null; edu: string; contracts: string[] };

// ADAPTER : valeurs de l'enum contractType (CDI, CDD, INTERNSHIP…)
const LEVELS: Level[] = [
  { label: "Stagiaire", years: 0, edu: "BAC_PLUS_2", contracts: ["INTERNSHIP"] },
  { label: "Junior", years: 1, edu: "LICENCE", contracts: ["CDD", "CDI"] },
  { label: "Confirmé", years: 3, edu: "LICENCE", contracts: ["CDI"] },
  { label: "Senior", years: 6, edu: "ENGINEER", contracts: ["CDI"] },
];

type Template = {
  profession: string;
  titles: string[];
  core: string[];  // compétences possibles (obligatoires)
  extra: string[]; // compétences possibles (souhaitées)
  task: string;
};

const TEMPLATES: Template[] = [
  {
    profession: "Développeur web",
    titles: ["Développeur front-end", "Développeur back-end", "Développeur full stack", "Développeur web"],
    core: ["React", "TypeScript", "Node.js", "JavaScript", "PostgreSQL", "HTML", "CSS", "Python", "Django", "Java"],
    extra: ["Next.js", "Docker", "Git", "API REST", "Express.js", "MySQL", "Redis", "Figma"],
    task: "Vous concevrez et développerez des applications web fiables, en lien avec l'équipe produit.",
  },
  {
    profession: "Développeur mobile",
    titles: ["Développeur mobile", "Développeur React Native", "Développeur Flutter"],
    core: ["React Native", "Flutter", "Kotlin", "Swift", "TypeScript", "Dart"],
    extra: ["Firebase", "Git", "API REST", "JWT"],
    task: "Vous développerez des applications mobiles publiées sur Android et iOS.",
  },
  {
    profession: "Data analyst",
    titles: ["Data analyst", "Analyste de données", "Data scientist"],
    core: ["SQL", "Python", "Excel", "Power BI", "Pandas"],
    extra: ["Machine Learning", "NumPy", "Scikit-learn", "Data Science"],
    task: "Vous analyserez des données, construirez des tableaux de bord et présenterez vos conclusions.",
  },
  {
    profession: "Designer graphique",
    titles: ["Designer UI/UX", "Graphiste", "Designer graphique"],
    core: ["Figma", "Photoshop", "Illustrator", "UI design", "UX design"],
    extra: ["Branding", "Canva"],
    task: "Vous créerez des maquettes, des identités visuelles et des supports de communication.",
  },
  {
    profession: "Comptable",
    titles: ["Comptable", "Assistant comptable", "Comptable général"],
    core: ["Comptabilité", "Excel", "Fiscalité", "Sage", "Paie"],
    extra: ["Gestion de projet", "Word"],
    task: "Vous tiendrez la comptabilité, suivrez les déclarations et participerez aux clôtures.",
  },
  {
    profession: "Marketing digital",
    titles: ["Chargé de marketing digital", "Community manager", "Spécialiste SEO"],
    core: ["Marketing digital", "SEO", "Community management", "Canva"],
    extra: ["Excel", "Photoshop", "Communication"],
    task: "Vous piloterez des campagnes en ligne et suivrez leurs résultats.",
  },
  {
    profession: "Technicien réseau",
    titles: ["Technicien réseau", "Administrateur systèmes et réseaux", "Technicien support"],
    core: ["Réseaux", "Linux", "Cybersécurité"],
    extra: ["Bash", "Docker", "Azure", "AWS"],
    task: "Vous administrerez l'infrastructure et assurerez la sécurité des postes et des serveurs.",
  },
  {
    profession: "Électricien bâtiment",
    titles: ["Électricien bâtiment", "Technicien électricien"],
    core: ["Installation électrique", "Câblage", "Lecture de schémas"],
    extra: ["Dépannage", "AutoCAD"],
    task: "Vous réaliserez des installations, des dépannages et des mises aux normes sur chantier.",
  },
];

// Générateur pseudo-aléatoire reproductible : même graine, mêmes offres.
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = rng(2026);
const pick = <T>(a: T[]): T => a[Math.floor(random() * a.length)];
const sample = <T>(a: T[], n: number): T[] =>
  [...a].sort(() => random() - 0.5).slice(0, Math.min(n, a.length));

async function main() {
  const perIndex = process.argv.indexOf("--per-company");
  const PER = perIndex > -1 ? Number(process.argv[perIndex + 1]) : 6; // offres par société

  // --delete : supprime les offres de test qui n'ont aucune candidature
  if (process.argv.includes("--delete")) {
    const { count } = await prisma.job.deleteMany({
      where: { description: { endsWith: MARK }, applications: { none: {} } },
    });
    console.log(`${count} offre(s) de test supprimée(s) (celles avec candidatures sont conservées).`);
    return;
  }

  const companies = await prisma.company.findMany({ select: { id: true, name: true } });
  if (companies.length === 0) throw new Error("Aucune société dans la base.");

  const skillRows = await prisma.skill.findMany({ select: { id: true, name: true } });
  const skillId = new Map(skillRows.map((s) => [s.name, s.id]));
  const missingProfessions = new Set<string>();
  const summary: { societe: string; offres: number }[] = [];

  for (const company of companies) {
    let made = 0;
    let attempts = 0;
    while (made < PER && attempts < PER * 10) {
      attempts++;
      const tpl = pick(TEMPLATES);
      const level = pick(LEVELS);
      const city = pick(CITIES);
      const mode = pick(MODES);
      const title = `${pick(tpl.titles)}${
        level.label === "Confirmé" ? "" : ` ${level.label.toLowerCase()}`
      }`;

      // Pas de doublon (même titre, même société, même ville)
      const duplicate = await prisma.job.findFirst({
        where: { title, companyId: company.id, place: { name: city } },
        select: { id: true },
      });
      if (duplicate) continue;

      const required = sample(tpl.core, 2 + Math.floor(random() * 3)).filter((n) => skillId.has(n));
      const optional = sample(tpl.extra, 1 + Math.floor(random() * 3)).filter(
        (n) => skillId.has(n) && !required.includes(n),
      );
      if (required.length === 0) continue;

      // ADAPTER : le champ du nom du métier (nameFr ?) selon le schéma
      const profession = await prisma.profession.findFirst({
        where: { nameFr: { equals: tpl.profession, mode: "insensitive" } },
        select: { id: true },
      });
      if (!profession) missingProfessions.add(tpl.profession);
      const place = await prisma.place.findFirst({
        where: { name: { equals: city, mode: "insensitive" } },
        select: { id: true },
      });

      const description =
        `${company.name} recrute : ${title.toLowerCase()} à ${city}. ${tpl.task} ` +
        `Compétences requises : ${required.join(", ")}. ` +
        (optional.length ? `Appréciées : ${optional.join(", ")}. ` : "") +
        (level.years ? `${level.years} an(s) d'expérience minimum.` : "Débutants acceptés.") +
        MARK;

      await prisma.job.create({
        data: {
          title,
          description,
          companyId: company.id,
          professionId: profession?.id ?? null,
          placeId: place?.id ?? null,
          experienceMinYears: level.years,
          educationLevel: level.edu as never,
          contractType: pick(level.contracts) as never, // ADAPTER
          workMode: mode as never,                       // ADAPTER
          status: "PUBLISHED",
          publishedAt: new Date(Date.now() - Math.floor(random() * 14) * 86_400_000),
          skills: {
            create: [
              ...required.map((n) => ({ required: true, skillId: skillId.get(n)! })),
              ...optional.map((n) => ({ required: false, skillId: skillId.get(n)! })),
            ],
          },
          languages: { create: [{ languageCode: "fr", minLevel: "B1" as never }] },
        },
      });
      made++;
    }
    summary.push({ societe: company.name, offres: made });
  }

  console.table(summary);
  if (missingProfessions.size) {
    console.warn(
      "Métiers absents de la table (offres créées sans métier) :",
      [...missingProfessions].join(", "),
    );
  }
}

main().finally(() => prisma.$disconnect());
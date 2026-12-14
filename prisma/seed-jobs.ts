import { prisma } from "../src/lib/prisma";

type Seed = {
  title: string;
  description: string;
  profession: string; // nom du métier (existant ou non)
  city: string;       // nom de la ville dans la table Place
  years: number | null;
  education: "NONE" | "BAC" | "BAC_PLUS_2" | "LICENCE" | "MASTER" | "ENGINEER" | "DOCTORATE";
  contract: string;   // ADAPTER : valeurs de l'enum contractType
  mode: string;       // ADAPTER : valeurs de l'enum workMode (doit contenir "REMOTE")
  required: string[];
  optional: string[];
  languages: { code: string; minLevel: string }[];
};

const JOBS: Seed[] = [
  {
    title: "Développeur front-end React",
    description: "Nous recherchons un développeur front-end pour construire des interfaces web modernes avec React, TypeScript et Next.js. Vous intégrerez des maquettes Figma, consommerez des API REST et optimiserez les performances.",
    profession: "Développeur web", city: "Tunis", years: 2, education: "LICENCE",
    contract: "CDI", mode: "ONSITE",
    required: ["React", "TypeScript", "HTML", "CSS"], optional: ["Next.js", "Git", "Figma"],
    languages: [{ code: "fr", minLevel: "B2" }, { code: "en", minLevel: "B1" }],
  },
  {
    title: "Développeur full stack Node.js / React",
    description: "Développement d'une plateforme web : API REST avec Node.js et Express.js, base PostgreSQL, front React. Déploiement avec Docker et suivi du code avec Git.",
    profession: "Développeur web", city: "Nabeul", years: 3, education: "ENGINEER",
    contract: "CDI", mode: "HYBRID",
    required: ["Node.js", "React", "PostgreSQL"], optional: ["Express.js", "Docker", "Git", "API REST"],
    languages: [{ code: "fr", minLevel: "B2" }],
  },
  {
    title: "Stagiaire développeur web",
    description: "Stage de fin d'études pour participer au développement d'applications web avec JavaScript, HTML, CSS et un framework front-end. Encadrement par une équipe senior.",
    profession: "Développeur web", city: "Nabeul", years: 0, education: "BAC_PLUS_2",
    contract: "INTERNSHIP", mode: "ONSITE",
    required: ["JavaScript", "HTML", "CSS"], optional: ["React", "Git"],
    languages: [{ code: "fr", minLevel: "B1" }],
  },
  {
    title: "Développeur backend Python / Django",
    description: "Conception d'API avec Django et Django REST Framework, tâches asynchrones avec Celery et Redis, base de données MySQL ou PostgreSQL, communication temps réel avec WebSocket.",
    profession: "Développeur web", city: "Sousse", years: 4, education: "ENGINEER",
    contract: "CDI", mode: "ONSITE",
    required: ["Python", "Django", "Django REST Framework"], optional: ["Celery", "Redis", "WebSocket", "MySQL"],
    languages: [{ code: "fr", minLevel: "B2" }, { code: "en", minLevel: "B2" }],
  },
  {
    title: "Développeur React Native (télétravail)",
    description: "Développement d'une application mobile avec React Native et TypeScript pour une startup. Travail entièrement à distance, intégration d'API REST sécurisées par JWT.",
    profession: "Développeur mobile", city: "Tunis", years: 2, education: "LICENCE",
    contract: "CDI", mode: "REMOTE",
    required: ["React Native", "TypeScript"], optional: ["JWT", "API REST", "Git"],
    languages: [{ code: "en", minLevel: "B2" }],
  },
  {
    title: "Lead développeur Java / Spring Boot",
    description: "Encadrement d'une équipe de développeurs et conception de microservices avec Java et Spring Boot, bases MySQL et Oracle, intégration continue avec Jenkins.",
    profession: "Développeur web", city: "Sfax", years: 8, education: "ENGINEER",
    contract: "CDI", mode: "ONSITE",
    required: ["Java", "Spring Boot", "MySQL"], optional: ["Jenkins", "Docker", "Leadership"],
    languages: [{ code: "fr", minLevel: "C1" }, { code: "en", minLevel: "B2" }],
  },
  {
    title: "Designer UI/UX",
    description: "Création de maquettes et de prototypes avec Figma, conception de design systems, identité visuelle et supports de communication avec Photoshop et Illustrator.",
    profession: "Designer graphique", city: "Tunis", years: 2, education: "LICENCE",
    contract: "CDI", mode: "HYBRID",
    required: ["Figma", "UI design"], optional: ["Photoshop", "Illustrator", "Branding"],
    languages: [{ code: "fr", minLevel: "B2" }],
  },
  {
    title: "Graphiste junior",
    description: "Réalisation de supports print et digitaux, retouche d'images avec Photoshop, création de logos et chartes graphiques avec Illustrator.",
    profession: "Designer graphique", city: "Nabeul", years: 1, education: "BAC_PLUS_2",
    contract: "CDD", mode: "ONSITE",
    required: ["Photoshop", "Illustrator"], optional: ["Canva", "Branding"],
    languages: [{ code: "fr", minLevel: "B1" }],
  },
  {
    title: "Comptable",
    description: "Tenue de la comptabilité générale, déclarations fiscales, rapprochements bancaires et établissement de la paie avec Sage. Maîtrise d'Excel indispensable.",
    profession: "Comptable", city: "Tunis", years: 3, education: "LICENCE",
    contract: "CDI", mode: "ONSITE",
    required: ["Comptabilité", "Excel", "Fiscalité"], optional: ["Sage", "Paie"],
    languages: [{ code: "fr", minLevel: "B2" }],
  },
  {
    title: "Assistant comptable",
    description: "Saisie des écritures, suivi des factures fournisseurs et clients, aide à la clôture mensuelle. Poste idéal pour un débutant en comptabilité maîtrisant Excel.",
    profession: "Comptable", city: "Nabeul", years: 0, education: "BAC_PLUS_2",
    contract: "CDD", mode: "ONSITE",
    required: ["Excel", "Comptabilité"], optional: ["Sage"],
    languages: [{ code: "fr", minLevel: "B1" }],
  },
  {
    title: "Électricien bâtiment",
    description: "Installation de tableaux électriques, câblage de bâtiments, lecture de schémas et dépannage d'installations, mise aux normes.",
    profession: "Électricien bâtiment", city: "Bizerte", years: 2, education: "BAC",
    contract: "CDI", mode: "ONSITE",
    required: ["Installation électrique", "Câblage", "Lecture de schémas"], optional: ["Dépannage"],
    languages: [{ code: "fr", minLevel: "A2" }],
  },
  {
    title: "Développeur web junior (sans expérience exigée)",
    description: "Rejoignez notre équipe pour apprendre et développer des sites web avec HTML, CSS, JavaScript et React. Formation interne assurée.",
    profession: "Développeur web", city: "Hammamet", years: null, education: "NONE",
    contract: "CDD", mode: "ONSITE",
    required: ["HTML", "CSS"], optional: ["JavaScript", "React", "Git"],
    languages: [{ code: "fr", minLevel: "B1" }],
  },
];

const JOBS_2: Seed[] = [
  {
    title: "Développeur Next.js / TypeScript",
    description: "Développement d'applications web avec Next.js et TypeScript, intégration d'API REST, tests et revues de code au sein d'une équipe produit.",
    profession: "Développeur web", city: "Tunis", years: 3, education: "ENGINEER",
    contract: "CDI", mode: "HYBRID",
    required: ["Next.js", "TypeScript", "React"], optional: ["Git", "Docker", "API REST"],
    languages: [{ code: "fr", minLevel: "B2" }, { code: "en", minLevel: "B2" }],
  },
  {
    title: "Ingénieur DevOps",
    description: "Automatisation des déploiements, conteneurisation avec Docker et Kubernetes, pipelines CI/CD, supervision des serveurs Linux.",
    profession: "Technicien réseau", city: "Tunis", years: 4, education: "ENGINEER",
    contract: "CDI", mode: "HYBRID",
    required: ["Docker", "Linux", "CI/CD"], optional: ["Kubernetes", "AWS", "Bash"],
    languages: [{ code: "fr", minLevel: "B2" }, { code: "en", minLevel: "B2" }],
  },
  {
    title: "Data analyst Python / SQL",
    description: "Analyse de données, requêtes SQL, nettoyage avec Pandas et création de tableaux de bord Power BI pour les équipes métier.",
    profession: "Data analyst", city: "Sousse", years: 2, education: "MASTER",
    contract: "CDI", mode: "ONSITE",
    required: ["Python", "SQL", "Pandas"], optional: ["Power BI", "Excel", "Machine Learning"],
    languages: [{ code: "fr", minLevel: "B2" }],
  },
  {
    title: "Développeur PHP / Laravel",
    description: "Maintenance et évolution d'applications Laravel, conception de bases MySQL, développement d'API pour des clients du secteur tertiaire.",
    profession: "Développeur web", city: "Nabeul", years: 2, education: "LICENCE",
    contract: "CDI", mode: "ONSITE",
    required: ["PHP", "Laravel", "MySQL"], optional: ["Git", "JavaScript", "API REST"],
    languages: [{ code: "fr", minLevel: "B2" }],
  },
  {
    title: "Développeur .NET / C#",
    description: "Développement d'applications de gestion avec .NET et C#, bases de données SQL, travail en méthode agile.",
    profession: "Développeur web", city: "Sfax", years: 3, education: "ENGINEER",
    contract: "CDI", mode: "ONSITE",
    required: [".NET", "C#", "SQL"], optional: ["Agile", "Git"],
    languages: [{ code: "fr", minLevel: "B2" }],
  },
  {
    title: "Administrateur systèmes et réseaux",
    description: "Administration des serveurs et du réseau interne, sécurité des postes, support de niveau 2.",
    profession: "Technicien réseau", city: "Bizerte", years: 2, education: "LICENCE",
    contract: "CDI", mode: "ONSITE",
    required: ["Réseaux", "Linux", "Cybersécurité"], optional: ["Bash", "Azure"],
    languages: [{ code: "fr", minLevel: "B1" }],
  },
  {
    title: "Chargé de marketing digital",
    description: "Pilotage de campagnes en ligne, référencement naturel, animation des réseaux sociaux et suivi des résultats.",
    profession: "Marketing digital", city: "Hammamet", years: 1, education: "LICENCE",
    contract: "CDD", mode: "HYBRID",
    required: ["Marketing digital", "SEO", "Community management"], optional: ["Canva", "Excel"],
    languages: [{ code: "fr", minLevel: "B2" }, { code: "en", minLevel: "B1" }],
  },
  {
    title: "Stagiaire développeur mobile",
    description: "Stage de fin d'études : développement d'une application mobile React Native encadré par un développeur senior.",
    profession: "Développeur mobile", city: "Tunis", years: 0, education: "BAC_PLUS_2",
    contract: "INTERNSHIP", mode: "ONSITE",
    required: ["React Native", "JavaScript"], optional: ["TypeScript", "Git"],
    languages: [{ code: "fr", minLevel: "B1" }],
  },
];

const ALL: Seed[] = [...JOBS, ...JOBS_2];

async function createJobs(company: { id: string; name: string }, list: Seed[]) {
  const skillRows = await prisma.skill.findMany({ select: { id: true, name: true } });
  const byName = new Map(skillRows.map((s) => [s.name, s.id]));
  const link = (names: string[], required: boolean) =>
    names.flatMap((n) => (byName.has(n) ? [{ required, skillId: byName.get(n)! }] : []));

  let created = 0;
  for (const j of list) {
    // Pas de doublon pour cette société
    const exists = await prisma.job.findFirst({
      where: { title: j.title, companyId: company.id },
      select: { id: true },
    });
    if (exists) continue;

    // ADAPTER : le champ du nom du métier (nameFr ?) et celui de la ville (name) selon le schéma.
    const profession = await prisma.profession.findFirst({
      where: { nameFr: { equals: j.profession, mode: "insensitive" } },
      select: { id: true },
    });
    const place = await prisma.place.findFirst({
      where: { name: { equals: j.city, mode: "insensitive" } },
      select: { id: true },
    });
    if (!profession) console.warn(`Métier absent : ${j.profession} (offre « ${j.title} » créée sans métier)`);
    if (!place) console.warn(`Ville absente : ${j.city} (offre « ${j.title} » créée sans ville)`);

    await prisma.job.create({
      data: {
        title: j.title,
        description: j.description,
        companyId: company.id,
        professionId: profession?.id ?? null,
        placeId: place?.id ?? null,
        experienceMinYears: j.years,
        educationLevel: j.education,
        contractType: j.contract as never, // ADAPTER
        workMode: j.mode as never,         // ADAPTER
        status: "PUBLISHED",
        publishedAt: new Date(),
        skills: { create: [...link(j.required, true), ...link(j.optional, false)] },
        languages: {
          create: j.languages.map((l) => ({ languageCode: l.code, minLevel: l.minLevel as never })),
        },
      },
    });
    created++;
  }
  return created;
}

async function main() {
  // Toutes les sociétés de la base (et non plus seulement la première)
  const companies = await prisma.company.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  if (companies.length === 0) {
    throw new Error("Aucune société dans la base : créez d'abord des comptes employeur.");
  }

  const perIndex = process.argv.indexOf("--per-company");
  const PER = perIndex > -1 ? Number(process.argv[perIndex + 1]) : 8;
  const everything = process.argv.includes("--all"); // toutes les offres pour chaque société

  const summary: { societe: string; offres: number }[] = [];
  for (const [i, company] of companies.entries()) {
    // Par défaut, chaque société reçoit un lot différent (décalage circulaire dans la liste).
    const batch = everything
      ? ALL
      : Array.from({ length: Math.min(PER, ALL.length) }, (_, k) => ALL[(i * PER + k) % ALL.length]);
    summary.push({ societe: company.name, offres: await createJobs(company, batch) });
  }
  console.table(summary);
}

main().finally(() => prisma.$disconnect());
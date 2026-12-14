import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

type C = {
  n: number; name: string; headline: string;
  prof: string; place: string; years: number; skills: string[];
};

// slugs de profession (seed-p2) | noms de lieux | noms de compétences
const CANDIDATES: C[] = [
  { n: 1,  name: "Sara Ben Ali",     headline: "Développeuse React",        prof: "web-developer",    place: "Nabeul", years: 3, skills: ["React", "TypeScript"] },
  { n: 2,  name: "Ahmed Trabelsi",   headline: "Développeur Node.js",       prof: "web-developer",    place: "Tunis",  years: 6, skills: ["TypeScript", "Node.js", "PostgreSQL"] },
  { n: 3,  name: "Mariem Gharbi",    headline: "Designer UI",               prof: "graphic-designer", place: "Tunis",  years: 2, skills: ["Figma"] },
  { n: 4,  name: "Youssef Jlassi",   headline: "Full stack junior",         prof: "web-developer",    place: "Nabeul", years: 1, skills: ["React", "Node.js"] },
  { n: 5,  name: "Ines Hamdi",       headline: "Développeuse front-end",    prof: "web-developer",    place: "Sousse", years: 4, skills: ["React", "TypeScript", "Figma"] },
  { n: 6,  name: "Karim Mansour",    headline: "Développeur back-end",      prof: "web-developer",    place: "Sfax",   years: 8, skills: ["Node.js", "PostgreSQL"] },
  { n: 7,  name: "Nour Bouzid",      headline: "Développeuse React senior", prof: "web-developer",    place: "Nabeul", years: 7, skills: ["React", "TypeScript", "Node.js", "PostgreSQL"] },
  { n: 8,  name: "Hedi Saidi",       headline: "Comptable",                 prof: "accountant",       place: "Tunis",  years: 5, skills: ["Excel"] },
  { n: 9,  name: "Amira Chaabane",   headline: "Designer graphique",        prof: "graphic-designer", place: "Sousse", years: 4, skills: ["Figma"] },
  { n: 10, name: "Walid Ferchichi",  headline: "Électricien bâtiment",      prof: "electrician",      place: "Nabeul", years: 10, skills: [] },
  { n: 11, name: "Salma Ayari",      headline: "Développeuse débutante",    prof: "web-developer",    place: "Tunis",  years: 0, skills: ["React"] },
  { n: 12, name: "Omar Dridi",       headline: "Développeur TypeScript",    prof: "web-developer",    place: "Nabeul", years: 2, skills: ["TypeScript"] },
];

async function main() {
  const passwordHash = await bcrypt.hash("Password123!", 10);

  for (const c of CANDIDATES) {
    const email = `match${c.n}@test.local`;
    const [profession, place] = await Promise.all([
      prisma.profession.findUnique({ where: { slug: c.prof } }),
      prisma.place.findFirst({ where: { name: c.place } }),
    ]);

    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: { email, name: c.name, role: "CANDIDATE", passwordHash },
    });

    const data = {
      headline: c.headline,
      professionId: profession?.id ?? null,
      placeId: place?.id ?? null,
      yearsExperience: c.years,
      profileVisibility: "SEARCHABLE" as const,
    };
    const profile = await prisma.candidateProfile.upsert({
      where: { userId: user.id },
      update: data,
      create: { userId: user.id, ...data },
    });

    for (const skillName of c.skills) {
      const skill = await prisma.skill.findUnique({ where: { name: skillName } });
      if (!skill) continue;
      await prisma.candidateSkill.upsert({
        where: { candidateId_skillId: { candidateId: profile.id, skillId: skill.id } },
        update: {},
        create: { candidateId: profile.id, skillId: skill.id },
      });
    }
  }
  console.log(`${CANDIDATES.length} candidats de test créés (match1..match12@test.local).`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
import { prisma } from "@/lib/prisma";
import { scoreByRules } from "./rules";
import { mlScores, toPercent, type MlItem } from "./ml-client";
import { SKILLS } from "./skill-catalog";

export async function recommendJobs(userId: string, limit = 20) {
  const me = await prisma.candidateProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      headline: true, bio: true, professionId: true, placeId: true, yearsExperience: true,
      educationLevel: true,
      profession: { select: { slug: true } },
      place: { select: { name: true } },
      skills: { select: { skill: { select: { name: true } } } },
      languages: { select: { languageCode: true, level: true } },
      cvs: { where: { isActive: true }, orderBy: { uploadedAt: "desc" }, take: 1, select: { parsedText: true } },
    },
  });
  if (!me) {
    return { profileMissing: true as const, profileEmpty: false as const, engine: "none", ranked: [] };
  }

  const mySkills = me.skills
    .map((s) => s.skill.name)
    .filter((name) => Object.prototype.hasOwnProperty.call(SKILLS, name));
  const cvText =
    me.cvs[0]?.parsedText ??
    [me.headline, me.bio, mySkills.join(", ")].filter(Boolean).join(". ");

  const profileEmpty =
    mySkills.length === 0 &&
    !me.professionId &&
    !me.placeId &&
    me.yearsExperience == null &&
    cvText.trim().length === 0;
  if (profileEmpty) {
    return { profileMissing: false as const, profileEmpty: true as const, engine: "none", ranked: [] };
  }

  const jobs = await prisma.job.findMany({
    where: {
      status: "PUBLISHED",
      OR: [{ deadline: null }, { deadline: { gte: new Date() } }],
      applications: { none: { candidateId: me.id } },
    },
    orderBy: { publishedAt: "desc" },
    take: 300,
    select: {
      id: true, title: true, description: true, contractType: true, workMode: true,
      professionId: true, placeId: true, experienceMinYears: true, educationLevel: true,
      profession: { select: { slug: true } },
      place: { select: { name: true } },
      company: { select: { name: true, slug: true } },
      skills: { select: { required: true, skill: { select: { name: true } } } },
      languages: { select: { languageCode: true, minLevel: true } },
    },
  });

  if (jobs.length === 0) {
    return {
      profileMissing: false as const,
      profileEmpty: false as const,
      engine: "lgbm-ranker-v1",
      ranked: [],
    };
  }

  const cand = {
    professionId: me.professionId,
    placeId: me.placeId,
    years: me.yearsExperience,
    educationLevel: me.educationLevel,
    languages: me.languages.map(({ languageCode, level }) => ({ code: languageCode, level })),
    skills: mySkills,
  };

  // Les règles ne fournissent que les détails de compétences; le modèle classe les offres.
  const withRules = jobs.map((j) => ({
    job: j,
    match: scoreByRules(
      {
        professionId: j.professionId, placeId: j.placeId, remote: j.workMode === "REMOTE",
        minYears: j.experienceMinYears,
        educationLevel: j.educationLevel,
        languages: j.languages.map(({ languageCode, minLevel }) => ({ code: languageCode, minLevel })),
        skills: j.skills.map((s) => ({ name: s.skill.name, required: s.required })),
      },
      cand,
    ),
  }));

  const items: MlItem[] = jobs.map((j) => ({
    cv: {
      text: cvText, skills: mySkills, years: me.yearsExperience,
      city: me.place?.name ?? null, prof: me.profession?.slug ?? null,
    },
    job: {
      text: `${j.title}. ${j.description}`.slice(0, 2000),
      skills: j.skills.map((s) => s.skill.name),
      min_years: j.experienceMinYears, city: j.place?.name ?? null,
      remote: j.workMode === "REMOTE", prof: j.profession?.slug ?? null,
    },
  }));
  const ml = await mlScores(items);
  const pct = ml ? toPercent(ml) : null;

  if (!pct) {
    return {
      profileMissing: false as const,
      profileEmpty: false as const,
      engine: "unavailable",
      ranked: [],
    };
  }

  const ranked = withRules
    .map((r, i) => ({
      job: r.job,
      match: { ...r.match, score: pct[i], modelVersion: "lgbm-ranker-v1" },
    }))
    .sort((a, b) => b.match.score - a.match.score)
    .slice(0, limit);

  return {
    profileMissing: false as const,
    profileEmpty: false as const,
    engine: "lgbm-ranker-v1",
    ranked,
  };
}

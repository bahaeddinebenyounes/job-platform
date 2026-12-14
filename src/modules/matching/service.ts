import { prisma } from "@/lib/prisma";
import { notFound } from "@/lib/errors";
import { scoreByRules } from "./rules";
import { mlScores, toPercent, type MlItem } from "./ml-client";

export async function recommendCandidates(companyId: string, jobId: string) {
  const job = await prisma.job.findFirst({
    where: { id: jobId, companyId }, // l'offre doit appartenir à la société connectée
    select: {
      id: true, title: true, description: true, professionId: true, placeId: true,
      workMode: true, experienceMinYears: true, educationLevel: true,
      profession: { select: { slug: true } },
      place: { select: { name: true } },
      skills: { select: { required: true, skill: { select: { name: true } } } },
      languages: { select: { languageCode: true, minLevel: true } },
    },
  });
  if (!job) throw notFound();

  const candidates = await prisma.candidateProfile.findMany({
    where: {
      OR: [
        { profileVisibility: "SEARCHABLE" },
        { applications: { some: { jobId } } },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 300,
    select: {
      id: true,
      headline: true, bio: true, professionId: true, placeId: true,
      yearsExperience: true, educationLevel: true,
      profession: { select: { slug: true } },
      place: { select: { name: true } },
      skills: { select: { skill: { select: { name: true } } } },
      languages: { select: { languageCode: true, level: true } },
      cvs: { where: { isActive: true }, orderBy: { uploadedAt: "desc" }, take: 1, select: { parsedText: true } },
    },
  });

  const withRules = candidates.map((candidate) => {
    return {
      candidate,
      match: scoreByRules(
        {
          professionId: job.professionId,
          placeId: job.placeId,
          remote: job.workMode === "REMOTE",
          minYears: job.experienceMinYears,
          educationLevel: job.educationLevel,
          languages: job.languages.map(({ languageCode, minLevel }) => ({
            code: languageCode,
            minLevel,
          })),
          skills: job.skills.map(({ required, skill }) => ({ name: skill.name, required })),
        },
        {
          professionId: candidate.professionId,
          placeId: candidate.placeId,
          years: candidate.yearsExperience,
          educationLevel: candidate.educationLevel,
          languages: candidate.languages.map(({ languageCode, level }) => ({
            code: languageCode,
            level,
          })),
          skills: candidate.skills.map(({ skill }) => skill.name),
        },
      ),
    };
  });

  const jobPart = {
    text: `${job.title}. ${job.description}`.slice(0, 2000),
    skills: job.skills.map((s) => s.skill.name),
    min_years: job.experienceMinYears, city: job.place?.name ?? null,
    remote: job.workMode === "REMOTE", prof: job.profession?.slug ?? null,
  };
  const items: MlItem[] = candidates.map((candidate) => {
    const sk = candidate.skills.map((s) => s.skill.name);
    return {
      cv: {
        text: candidate.cvs[0]?.parsedText ?? [candidate.headline, candidate.bio, sk.join(", ")].filter(Boolean).join(". "),
        skills: sk,
        years: candidate.yearsExperience,
        city: candidate.place?.name ?? null,
        prof: candidate.profession?.slug ?? null,
      },
      job: jobPart,
    };
  });

  const ml = await mlScores(items);
  const pct = ml ? toPercent(ml) : null;
  const ranked = withRules
    .map(({ candidate, match }, i) => ({
      id: candidate.id,
      headline: candidate.headline,
      profession: candidate.profession?.slug ?? null,
      place: candidate.place?.name ?? null,
      years: candidate.yearsExperience,
      match: pct ? { ...match, score: pct[i], modelVersion: "lgbm-ranker-v1" } : match,
    }))
    .sort((a, b) => b.match.score - a.match.score);
  return { job, ranked, engine: pct ? "lgbm-ranker-v1" : "none" };
}
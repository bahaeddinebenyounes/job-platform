import type { CandidateFeatures, JobFeatures, MatchBreakdown } from "./types";
import type { EducationLevel, LanguageLevel } from "@/generated/prisma/client";

export const RULES_VERSION = "rules-v2";
const W = {
  skills: 0.4,
  experience: 0.15,
  profession: 0.15,
  location: 0.1,
  education: 0.1,
  languages: 0.1,
};
const EDUCATION_ORDER: EducationLevel[] = [
  "NONE", "BAC", "BAC_PLUS_2", "LICENCE", "MASTER", "ENGINEER", "DOCTORATE",
];
const LANGUAGE_ORDER: LanguageLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2", "NATIVE"];

export function scoreByRules(job: JobFeatures, cand: CandidateFeatures): MatchBreakdown {
  const have = new Set(cand.skills.map((s) => s.toLowerCase()));

  const required = job.skills.filter((s) => s.required);
  const optional = job.skills.filter((s) => !s.required);
  const hit = (list: typeof required) => list.filter((s) => have.has(s.name.toLowerCase()));

  const reqRatio = required.length ? hit(required).length / required.length : 1;
  const optRatio = optional.length ? hit(optional).length / optional.length : 1;
  const skills = job.skills.length ? 0.8 * reqRatio + 0.2 * optRatio : 0.5;

  const experience =
    job.minYears == null ? 1 : cand.years == null ? 0.3 : Math.min(1, cand.years / job.minYears);
  const profession =
    !job.professionId ? 0.5 : job.professionId === cand.professionId ? 1 : 0;
  const location = job.remote || !job.placeId ? 1 : job.placeId === cand.placeId ? 1 : 0;
  const requiredEducation = job.educationLevel;
  const candidateEducation = cand.educationLevel;
  const education =
    !requiredEducation || requiredEducation === "NONE"
      ? 1
      : !candidateEducation
        ? 0.3
        : Math.min(
            1,
            EDUCATION_ORDER.indexOf(candidateEducation) /
              EDUCATION_ORDER.indexOf(requiredEducation),
          );
  const candidateLanguages = new Map(cand.languages.map(({ code, level }) => [code.toLowerCase(), level]));
  const languages = job.languages.length
    ? job.languages.filter(({ code, minLevel }) => {
        const candidateLevel = candidateLanguages.get(code.toLowerCase());
        return candidateLevel != null &&
          LANGUAGE_ORDER.indexOf(candidateLevel) >= LANGUAGE_ORDER.indexOf(minLevel);
      }).length / job.languages.length
    : 1;

  const score =
    100 *
    (W.skills * skills +
      W.experience * experience +
      W.profession * profession +
      W.location * location +
      W.education * education +
      W.languages * languages);

  return {
    score: Math.round(score),
    matchedSkills: job.skills.filter((s) => have.has(s.name.toLowerCase())).map((s) => s.name),
    missingSkills: job.skills.filter((s) => !have.has(s.name.toLowerCase())).map((s) => s.name),
    components: { skills, experience, profession, location, education, languages },
    modelVersion: RULES_VERSION,
  };
}
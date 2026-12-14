import type { EducationLevel, LanguageLevel } from "@/generated/prisma/client";

export type MatchBreakdown = {
  score: number; // 0..100
  matchedSkills: string[];
  missingSkills: string[];
  components: {
    skills: number;      // 0..1
    experience: number;  // 0..1
    profession: number;  // 0..1
    location: number;    // 0..1
    education: number;   // 0..1
    languages: number;   // 0..1
  };
  modelVersion: string;
};

export type JobFeatures = {
  professionId: string | null;
  placeId: string | null;
  remote: boolean;
  minYears: number | null;
  educationLevel: EducationLevel | null;
  languages: { code: string; minLevel: LanguageLevel }[];
  skills: { name: string; required: boolean }[];
};

export type CandidateFeatures = {
  professionId: string | null;
  placeId: string | null;
  years: number | null;
  educationLevel: EducationLevel | null;
  languages: { code: string; level: LanguageLevel }[];
  skills: string[];
};
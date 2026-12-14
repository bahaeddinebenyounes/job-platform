import type { EducationLevel, LanguageLevel } from "@/generated/prisma/client";
import { SKILLS } from "./skill-catalog";

export type CvProfession = { nameFr: string; slug: string };
export type CvPlace = { id: string; name: string };
export type CvExperience = {
  title: string;
  companyName: string;
  location: string | null;
  startDate: Date | null;
  endDate: Date | null;
  isCurrent: boolean;
  description: string | null;
};
export type CvEducation = {
  degree: string;
  field: string | null;
  school: string;
  startDate: Date | null;
  endDate: Date | null;
  isCurrent: boolean;
  description: string | null;
};

export type CvSections = {
  header: string;
  profile: string;
  skills: string;
  experiences: string;
  education: string;
  languages: string;
  projects: string;
  certifications: string;
  other: string;
};

const SECTION_HEADINGS: { key: keyof Omit<CvSections, "header">; names: string[] }[] = [
  { key: "experiences", names: ["expérience professionnelle", "expériences professionnelles", "professional experience", "work experience", "expérience", "experiences", "experience"] },
  { key: "education", names: ["formation académique", "parcours académique", "academic background", "educational background", "formation", "education"] },
  { key: "skills", names: ["compétences techniques", "compétences informatiques", "compétences", "technical skills", "skills"] },
  { key: "languages", names: ["langues", "languages"] },
  { key: "profile", names: ["profil professionnel", "à propos de moi", "à propos", "profile", "about me", "summary", "résumé", "objectif"] },
  { key: "projects", names: ["projets académiques", "projets", "academic projects", "projects"] },
  { key: "certifications", names: ["certifications", "certification"] },
  { key: "other", names: ["bénévolat et engagement associatif", "engagement associatif", "centres d’intérêt", "references"] },
];

function normalize(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase();
}

function cleanLine(value: string): string {
  return value.replace(/^[\s\-*•·|]+|[\s\-*•·|]+$/g, "").replace(/\s+/g, " ").trim();
}

function findHeading(line: string): { key: keyof Omit<CvSections, "header">; remainder: string } | null {
  const cleaned = line.replace(/^[\s\-*•·|]+/, "").trim();
  const normalized = normalize(cleaned);
  for (const section of SECTION_HEADINGS) {
    for (const heading of section.names) {
      const normalizedHeading = normalize(heading);
      if (!normalized.startsWith(normalizedHeading)) continue;
      const next = normalized[normalizedHeading.length];
      if (next && !/[\s:：|–—-]/u.test(next)) continue;
      return {
        key: section.key,
        remainder: cleanLine(cleaned.slice(heading.length).replace(/^[\s:：|–—-]+/, "")),
      };
    }
  }
  return null;
}

export function splitSections(text: string): CvSections {
  const sections: CvSections = {
    header: "",
    profile: "",
    skills: "",
    experiences: "",
    education: "",
    languages: "",
    projects: "",
    certifications: "",
    other: "",
  };
  let active: keyof CvSections = "header";
  for (const line of text.split(/\r?\n/)) {
    const heading = findHeading(line);
    if (heading) {
      active = heading.key;
      if (heading.remainder) sections[active] += `${heading.remainder}\n`;
      continue;
    }
    sections[active] += `${line}\n`;
  }
  for (const key of Object.keys(sections) as (keyof CvSections)[]) {
    sections[key] = sections[key].trim();
  }
  return sections;
}

const PROFESSION_ALIASES: Record<string, string[]> = {
  "web-developer": [
    "développeur web", "développeuse web", "développeur full stack",
    "développeuse full stack", "développeur front-end", "développeuse front-end",
    "développeur back-end", "développeuse back-end", "web developer",
    "full stack developer", "frontend developer", "backend developer",
    "software developer", "software engineer",
  ],
  "graphic-designer": ["designer graphique", "designer ui/ux", "ui/ux designer", "graphiste", "graphic designer"],
  accountant: ["comptable", "assistant comptable", "accountant"],
  electrician: ["électricien", "électricienne", "technicien électricien", "electrician"],
};

const JOB_TITLE_PATTERN =
  /\b(?:développeur(?:se)?|developer|engineer|ingénieur(?:e)?|designer|graphiste|comptable|accountant|analyste|analyst|technicien(?:ne)?|technician|architecte|architect|manager|chef de projet|project manager|data scientist)\b/i;

export function parseHeader(
  header: string,
  profileText: string,
  professions: CvProfession[],
  places: CvPlace[],
): { headline: string | null; bio: string | null; professionName: string | null; placeId: string | null; placeName: string | null } {
  const lines = header.split(/\r?\n/).map(cleanLine).filter(Boolean).slice(0, 12);
  const titleLines = lines.filter((line) =>
    line.length <= 100 && line.split(/\s+/).length <= 8 && !/[.!?]$/.test(line),
  );
  const professionMatches = professions.flatMap((profession) => {
    const aliases = [
      profession.nameFr,
      profession.slug.replace(/-/g, " "),
      ...(PROFESSION_ALIASES[profession.slug] ?? []),
    ];
    return aliases
      .filter((alias) => titleLines.some((line) => normalize(line).includes(normalize(alias))))
      .map((alias) => ({ profession, alias }));
  }).sort((a, b) => normalize(b.alias).length - normalize(a.alias).length);
  const professionName = professionMatches[0]?.profession.nameFr ??
    titleLines.find((line) => JOB_TITLE_PATTERN.test(line)) ?? null;
  const headline = professionName;
  const explicitLocation = header.match(
    /(?:ville|city|location|basé[ea]? à|résidant[ea]? à|based in|located in)\s*[:\-]?\s*([^\n,;|]+)/i,
  )?.[1];
  const normalizedHeader = normalize(header);
  const placeMatches = places
    .filter((place) => explicitLocation
      ? normalize(explicitLocation).includes(normalize(place.name))
      : new RegExp(`(?<![\\p{L}\\p{N}])${normalize(place.name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu").test(normalizedHeader))
    .sort((a, b) => normalize(b.name).length - normalize(a.name).length);
  const place = placeMatches.length > 0 &&
    placeMatches.filter((candidate) => normalize(candidate.name) === normalize(placeMatches[0].name)).length === 1
    ? placeMatches[0]
    : null;
  const bio = cleanLine(profileText).slice(0, 1000) || null;
  return {
    headline,
    bio,
    professionName,
    placeId: place?.id ?? null,
    placeName: place?.name ?? null,
  };
}

function containsMention(text: string, value: string): boolean {
  const escaped = normalize(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "iu").test(normalize(text));
}

export function parseSkills(section: string): string[] {
  if (!section.trim()) return [];
  return Object.entries(SKILLS)
    .filter(([name, aliases]) => [name, ...aliases].some((alias) => containsMention(section, alias)))
    .map(([name]) => name);
}

const LANGUAGE_ALIASES: Record<string, string[]> = {
  fr: ["français", "french", "francais"],
  ar: ["arabe", "arabic", "العربية"],
  en: ["anglais", "english"],
  de: ["allemand", "german"],
  it: ["italien", "italian"],
  es: ["espagnol", "spanish"],
};

function languageLevel(text: string): LanguageLevel | null {
  const normalized = normalize(text);
  const explicit = normalized.match(/\b(a1|a2|b1|b2|c1|c2)\b/i);
  if (explicit) return explicit[1].toUpperCase() as LanguageLevel;
  if (/\b(native|natif|native speaker|maternelle|bilingue|mother tongue)\b/i.test(normalized)) return "NATIVE";
  if (/\b(courant|fluent|proficient)\b/i.test(normalized)) return "C1";
  if (/\b(advanced|avance)\b/i.test(normalized)) return "B2";
  if (/\b(intermediate|intermediaire)\b/i.test(normalized)) return "B1";
  if (/\b(beginner|debutant|basic)\b/i.test(normalized)) return "A1";
  return null;
}

export function parseLanguages(section: string): { languageCode: string; level: LanguageLevel }[] {
  if (!section.trim()) return [];
  const normalized = normalize(section);
  const found = Object.entries(LANGUAGE_ALIASES).flatMap(([languageCode, aliases]) =>
    aliases.flatMap((alias) => {
      const index = normalized.indexOf(normalize(alias));
      return index < 0 ? [] : [{ languageCode, index, alias }];
    }),
  ).sort((a, b) => a.index - b.index);
  const results: { languageCode: string; level: LanguageLevel }[] = [];
  for (let index = 0; index < found.length; index++) {
    const current = found[index];
    if (results.some(({ languageCode }) => languageCode === current.languageCode)) continue;
    const nextIndex = found[index + 1]?.index ?? normalized.length;
    const level = languageLevel(normalized.slice(current.index + current.alias.length, nextIndex));
    if (level) results.push({ languageCode: current.languageCode, level });
  }
  return results;
}

const MONTHS: Record<string, number> = {
  jan: 0, janv: 0, janvier: 0, january: 0, feb: 1, february: 1,
  mar: 2, mars: 2, march: 2, apr: 3, avril: 3, april: 3,
  may: 4, mai: 4, jun: 5, juin: 5, june: 5, jul: 6, juillet: 6, july: 6,
  aug: 7, aout: 7, august: 7, sep: 8, sept: 8, septembre: 8, september: 8,
  oct: 9, octobre: 9, october: 9, nov: 10, novembre: 10, november: 10,
  dec: 11, decembre: 11, december: 11,
};

const DATE_TOKEN =
  "(?:\\d{1,2}[/.]\\d{1,2}[/.](?:19|20)\\d{2}|\\d{1,2}[/.](?:19|20)\\d{2}|(?:jan(?:v(?:ier)?)?|feb(?:ruary)?|f[eé]vr(?:ier)?|mar(?:s|ch)?|apr(?:il)?|avr(?:il)?|mai|may|jun(?:e)?|juin|jul(?:y)?|juil(?:let)?|aug(?:ust)?|a[oô]ut|sep(?:t(?:ember)?)?|septembre|oct(?:ober)?|octobre|nov(?:ember)?|novembre|dec(?:ember)?|decembre)\\.?\\s+(?:19|20)\\d{2}|(?:19|20)\\d{2}|présent|present|en cours|current)";

function dateValue(value: string, endOfPeriod: boolean): Date | null {
  const normalized = normalize(value.trim());
  if (/^(present|en cours|current)$/.test(normalized)) return null;
  let match = normalized.match(/^(\d{1,2})[/.](\d{1,2})[/.]((?:19|20)\d{2})$/);
  if (match) return new Date(Date.UTC(Number(match[3]), Number(match[2]) - 1, Number(match[1])));
  match = normalized.match(/^(\d{1,2})[/.]((?:19|20)\d{2})$/);
  if (match) {
    const month = Number(match[1]) - 1;
    return new Date(Date.UTC(Number(match[2]), month, endOfPeriod ? new Date(Date.UTC(Number(match[2]), month + 1, 0)).getUTCDate() : 1));
  }
  match = normalized.match(/^((?:19|20)\d{2})[-/](\d{1,2})$/);
  if (match) {
    const month = Number(match[2]) - 1;
    return new Date(Date.UTC(Number(match[1]), month, endOfPeriod ? new Date(Date.UTC(Number(match[1]), month + 1, 0)).getUTCDate() : 1));
  }
  match = normalized.match(/^([a-z.]+)\s+((?:19|20)\d{2})$/);
  if (match) {
    const month = MONTHS[match[1].replace(".", "")];
    if (month != null) {
      return new Date(Date.UTC(Number(match[2]), month, endOfPeriod ? new Date(Date.UTC(Number(match[2]), month + 1, 0)).getUTCDate() : 1));
    }
  }
  match = normalized.match(/^((?:19|20)\d{2})$/);
  if (match) return new Date(Date.UTC(Number(match[1]), endOfPeriod ? 11 : 0, endOfPeriod ? 31 : 1));
  return null;
}

type ParsedDate = { startDate: Date | null; endDate: Date | null; isCurrent: boolean; marker: string };

function dateInfo(line: string, education: boolean): ParsedDate | null {
  const range = new RegExp(`(${DATE_TOKEN})\\s*(?:-|–|—|\\bto\\b|\\bà\\b|jusqu['’]?à)\\s*(${DATE_TOKEN})`, "iu").exec(line);
  if (range) {
    const isCurrent = /^(présent|present|en cours|current)$/iu.test(range[2].trim());
    return {
      startDate: dateValue(range[1], false),
      endDate: isCurrent ? null : dateValue(range[2], true),
      isCurrent,
      marker: range[0],
    };
  }
  const single = new RegExp(DATE_TOKEN, "iu").exec(line);
  if (!single) return null;
  const current = /^(présent|present|en cours|current)$/iu.test(single[0].trim());
  return education
    ? { startDate: null, endDate: current ? null : dateValue(single[0], true), isCurrent: false, marker: single[0] }
    : { startDate: current ? null : dateValue(single[0], false), endDate: null, isCurrent: current, marker: single[0] };
}

function locationIn(text: string, places: CvPlace[]): string | null {
  const found = places
    .filter((place) => containsMention(text, place.name))
    .sort((a, b) => b.name.length - a.name.length);
  return found.length > 0 ? found[0].name : null;
}

function entryLines(section: string): string[] {
  return section.split(/\r?\n/).map(cleanLine).filter(Boolean);
}

function splitTitleAndCompany(value: string): { title: string; companyName: string } {
  const cleaned = cleanLine(value.replace(new RegExp(DATE_TOKEN, "iu"), ""));
  const split = cleaned.match(/^(.+?)\s+(?:chez|at|@)\s+(.+)$/i) ??
    cleaned.match(/^(.+?)\s+[|–—]\s+(.+)$/);
  return {
    title: cleanLine(split?.[1] ?? cleaned).slice(0, 100),
    companyName: cleanLine(split?.[2] ?? "").slice(0, 100),
  };
}

function normalizedKey(value: string): string {
  return normalize(value).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function parseExperiences(section: string, places: CvPlace[] = []): CvExperience[] {
  const lines = entryLines(section);
  const result: CvExperience[] = [];
  const seen = new Set<string>();
  for (let index = 0; index < lines.length; index++) {
    const dates = dateInfo(lines[index], false);
    if (!dates || !dates.startDate) continue;
    const lineWithoutDate = cleanLine(lines[index].replace(dates.marker, ""));
    const inlineHeading = lineWithoutDate.split(/\s+/).length > 2 ? lineWithoutDate : "";
    const heading = inlineHeading || lines[index - 1] || lineWithoutDate;
    const parsedHeading = splitTitleAndCompany(heading);
    if (!parsedHeading.title || parsedHeading.title.split(/\s+/).length > 12) continue;
    const key = [
      normalizedKey(parsedHeading.title),
      normalizedKey(parsedHeading.companyName),
      dates.startDate.toISOString().slice(0, 10),
    ].join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    const missionLines: string[] = [];
    for (let next = index + 1; next < lines.length && !dateInfo(lines[next], false); next++) {
      if (lines[next].split(/\s+/).length <= 24) missionLines.push(lines[next]);
    }
    result.push({
      ...parsedHeading,
      location: locationIn(`${heading} ${lines[index]}`, places),
      startDate: dates.startDate,
      endDate: dates.endDate,
      isCurrent: dates.isCurrent,
      description: missionLines.join("\n").slice(0, 2000) || null,
    });
  }
  return result.sort((a, b) => (b.startDate?.getTime() ?? 0) - (a.startDate?.getTime() ?? 0));
}

const EDUCATION_ORDER: EducationLevel[] = [
  "NONE", "BAC", "BAC_PLUS_2", "LICENCE", "MASTER", "ENGINEER", "DOCTORATE",
];

function degreeLevel(value: string): EducationLevel | null {
  const normalized = normalize(value);
  if (/\b(doctorat|doctorate|ph\.?d\.?)\b/.test(normalized)) return "DOCTORATE";
  if (/\b(diplome d[' ]?ingenieur|ingenieur|engineering degree)\b/.test(normalized)) return "ENGINEER";
  if (/\b(master|mastere|maitrise|mba|msc)\b/.test(normalized)) return "MASTER";
  if (/\b(licence|bachelor|bsc)\b/.test(normalized)) return "LICENCE";
  if (/\b(bac\s*\+\s*[234]|bac plus [234]|bts|dut|deug|technicien superieur|brevet de technicien|etudes preparatoires)\b/.test(normalized)) return "BAC_PLUS_2";
  if (/\b(baccalaureat|baccalaureate|high school diploma|bac)\b/.test(normalized)) return "BAC";
  return null;
}

function educationDetails(value: string): { degree: string; field: string | null; school: string } {
  const parts = value.split(/\s+[–—|]\s+/).map(cleanLine).filter(Boolean);
  const degreePartIndex = parts.findIndex((part) => degreeLevel(part) !== null);
  const degreePart = degreePartIndex >= 0 ? parts[degreePartIndex] : parts[1] ?? "";
  const school = parts.find((_, index) => index !== degreePartIndex) ?? "";
  const field = degreePart.match(/\b(?:en|in|of)\s+(.+)$/i)?.[1]?.trim() ?? null;
  return { degree: degreePart.slice(0, 100), field: field?.slice(0, 100) ?? null, school: school.slice(0, 100) };
}

export function parseEducation(section: string): { educations: CvEducation[]; educationLevel: EducationLevel | null } {
  const lines = entryLines(section);
  const educations: CvEducation[] = [];
  const seen = new Set<string>();
  for (let index = 0; index < lines.length; index++) {
    const dates = dateInfo(lines[index], true);
    if (!dates) continue;
    const header = cleanLine(lines[index].replace(dates.marker, "")) || lines[index - 1] || "";
    const details = educationDetails(header);
    if (!details.degree) continue;
    const key = [
      normalizedKey(details.degree),
      normalizedKey(details.school),
      dates.startDate?.toISOString().slice(0, 10) ?? dates.endDate?.toISOString().slice(0, 10) ?? "",
    ].join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    const descriptionLines: string[] = [];
    for (let next = index + 1; next < lines.length && !dateInfo(lines[next], true); next++) {
      if (lines[next].split(/\s+/).length <= 24) descriptionLines.push(lines[next]);
    }
    educations.push({
      ...details,
      startDate: dates.startDate,
      endDate: dates.endDate,
      isCurrent: dates.isCurrent,
      description: descriptionLines.join("\n").slice(0, 2000) || null,
    });
  }
  const levels = educations.map(({ degree }) => degreeLevel(degree)).filter((level): level is EducationLevel => level !== null);
  const educationLevel = levels.sort((a, b) => EDUCATION_ORDER.indexOf(b) - EDUCATION_ORDER.indexOf(a))[0] ?? null;
  return { educations, educationLevel };
}

import type { EducationLevel, LanguageLevel } from "@/generated/prisma/client";
import { AppError } from "@/lib/errors";
import {
  parseEducation,
  parseExperiences,
  parseHeader,
  parseLanguages,
  parseSkills,
  splitSections,
  type CvEducation,
  type CvExperience,
  type CvPlace,
  type CvProfession,
} from "./cv-sections";

const MAX_PAGES = 20;
const MAX_PARSED_TEXT_LENGTH = 8000;

export type CandidateCvExtraction = {
  text: string;
  skillNames: string[];
  headline: string | null;
  bio: string | null;
  professionName: string | null;
  placeId: string | null;
  placeName: string | null;
  educationLevel: EducationLevel | null;
  languages: { languageCode: string; level: LanguageLevel }[];
  experiences: CvExperience[];
  educations: CvEducation[];
};

export async function extractCandidateCv(
  buffer: Uint8Array,
  professions: CvProfession[],
  places: CvPlace[],
): Promise<CandidateCvExtraction> {
  try {
    if (!buffer || buffer.length === 0) {
      throw new AppError(400, "CV_EMPTY_FILE", "Le fichier PDF est vide.");
    }

    const pdfData = new Uint8Array(buffer);
    if (new TextDecoder().decode(pdfData.slice(0, 5)) !== "%PDF-") {
      throw new AppError(400, "CV_INVALID_PDF", "Le fichier fourni n’est pas un PDF valide.");
    }

    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(pdfData);
    if (pdf.numPages > MAX_PAGES) {
      throw new AppError(400, "CV_TOO_MANY_PAGES", `Le PDF ne doit pas dépasser ${MAX_PAGES} pages.`);
    }
    const { text, totalPages } = await extractText(pdf, { mergePages: true });
    if (totalPages > MAX_PAGES) {
      throw new AppError(400, "CV_TOO_MANY_PAGES", `Le PDF ne doit pas dépasser ${MAX_PAGES} pages.`);
    }

    const parsedText = text.trim().slice(0, MAX_PARSED_TEXT_LENGTH);
    if (!parsedText) {
      throw new AppError(
        400,
        "CV_NO_TEXT",
        "Aucun texte lisible dans le PDF. Les PDF scannés ne sont pas pris en charge.",
      );
    }

    const sections = splitSections(parsedText);
    const header = parseHeader(sections.header, sections.profile, professions, places);
    const experiences = parseExperiences(sections.experiences, places);
    const education = parseEducation(sections.education);
    const professionName = header.professionName ?? experiences[0]?.title ?? null;

    return {
      text: parsedText,
      skillNames: parseSkills(sections.skills),
      headline: header.headline ?? professionName,
      bio: header.bio,
      professionName,
      placeId: header.placeId,
      placeName: header.placeName,
      educationLevel: education.educationLevel,
      languages: parseLanguages(sections.languages),
      experiences,
      educations: education.educations,
    };
  } catch (error) {
    console.error("CV extraction failed:", error);
    if (error instanceof AppError) throw error;
    throw new AppError(
      400,
      "CV_EXTRACTION_FAILED",
      "Impossible de lire ce PDF. Vérifiez qu’il est valide et non protégé.",
    );
  }
}

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { deletePrivateCandidateCv, savePrivateCandidateCv } from "@/lib/storage/candidate-cv";
import { resolveProfessionName } from "@/modules/employer/jobs/referentials";
import { yearsFromExperiences } from "./years";
import { extractCandidateCv } from "./cv-extraction";
import { SKILLS } from "./skill-catalog";

const MAX_PDF_BYTES = 2 * 1024 * 1024;
const uploadSchema = z.object({
  cv: z.instanceof(File)
    .refine((file) => file.size > 0, "Sélectionnez un fichier PDF.")
    .refine((file) => file.size <= MAX_PDF_BYTES, "Le PDF ne doit pas dépasser 2 Mo."),
});

export type CvUploadSummary = {
  profession: boolean;
  place: boolean;
  education: boolean;
  skills: number;
  languages: number;
  experiences: number;
  educations: number;
};

export type CvUploadState = {
  ok?: boolean;
  message?: string;
  summary?: CvUploadSummary;
};

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function experienceKey(value: {
  title: string;
  companyName: string;
  startDate: Date | null;
}): string {
  return `${normalize(value.title)}|${normalize(value.companyName)}|${value.startDate?.toISOString().slice(0, 10) ?? ""}`;
}

function educationKey(value: {
  degree: string;
  school: string;
  startDate: Date | null;
  endDate: Date | null;
}): string {
  const date = value.startDate ?? value.endDate;
  return `${normalize(value.degree)}|${normalize(value.school)}|${date?.toISOString().slice(0, 10) ?? ""}`;
}

export async function uploadCandidateCvAction(
  _previousState: CvUploadState,
  formData: FormData,
): Promise<CvUploadState> {
  const user = await requireRole("CANDIDATE");
  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (!profile) return { message: "Profil candidat introuvable." };

  const parsed = uploadSchema.safeParse({ cv: formData.get("cv") });
  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message ?? "Fichier invalide." };
  }
  if (parsed.data.cv.type && parsed.data.cv.type !== "application/pdf") {
    return { message: "Sélectionnez un fichier PDF." };
  }

  const buffer = Buffer.from(await parsed.data.cv.arrayBuffer());
  if (buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
    return { message: "Le fichier sélectionné n’est pas un PDF valide." };
  }

  const [professions, places] = await Promise.all([
    prisma.profession.findMany({ select: { nameFr: true, slug: true } }),
    prisma.place.findMany({ select: { id: true, name: true } }),
  ]);
  let extraction;
  try {
    extraction = await extractCandidateCv(buffer, professions, places);
  } catch (error) {
    if (error instanceof AppError) return { message: error.message };
    console.error("CV extraction failed", error);
    return { message: "Impossible de lire ce PDF. Vérifiez qu’il est valide et non protégé." };
  }

  let storedKey: string | null = null;
  try {
    const key = await savePrivateCandidateCv(buffer);
    storedKey = key;
    await prisma.$transaction(async (tx) => {
      const current = await tx.candidateProfile.findUnique({
        where: { id: profile.id },
        include: {
          skills: { select: { skillId: true } },
          languages: { select: { languageCode: true } },
          experiences: { select: { title: true, companyName: true, startDate: true } },
          educations: { select: { degree: true, school: true, startDate: true, endDate: true } },
        },
      });
      if (!current) throw new AppError(404, "CANDIDATE_NOT_FOUND", "Profil candidat introuvable.");

      const replaceExisting = formData.get("replaceExisting") === "true";
      const canSet = (value: string | null | undefined) => replaceExisting || !value?.trim();
      const resolvedProfessionId = extraction.professionName && canSet(current.professionId)
        ? await resolveProfessionName(extraction.professionName, tx)
        : null;
      const importingHeadline = Boolean(extraction.headline && canSet(current.headline));
      const importingBio = Boolean(extraction.bio && canSet(current.bio));
      const importingPlace = Boolean(extraction.placeId && canSet(current.placeId));
      const importingEducationLevel = Boolean(extraction.educationLevel && canSet(current.educationLevel));
      const profileData = {
        ...(extraction.headline && canSet(current.headline) ? { headline: extraction.headline } : {}),
        ...(extraction.bio && canSet(current.bio) ? { bio: extraction.bio } : {}),
        ...(resolvedProfessionId ? { professionId: resolvedProfessionId } : {}),
        ...(extraction.placeId && canSet(current.placeId) ? { placeId: extraction.placeId } : {}),
        ...(extraction.placeName && canSet(current.location) ? { location: extraction.placeName } : {}),
        ...(extraction.educationLevel && canSet(current.educationLevel)
          ? { educationLevel: extraction.educationLevel }
          : {}),
      };
      const extractedFields: string[] = [];
      if (importingHeadline) extractedFields.push("headline");
      if (importingBio) extractedFields.push("bio");
      if (resolvedProfessionId) extractedFields.push("profession");
      if (importingPlace) extractedFields.push("place");
      if (importingEducationLevel) extractedFields.push("educationLevel");
      const yearsExperience = yearsFromExperiences(extraction.experiences);
      if (yearsExperience != null && (replaceExisting || current.yearsExperience == null)) {
        Object.assign(profileData, { yearsExperience });
        extractedFields.push("yearsExperience");
      }
      if (Object.keys(profileData).length > 0) {
        await tx.candidateProfile.update({ where: { id: current.id }, data: profileData });
      }

      const skillIds = new Set<string>();
      for (const name of extraction.skillNames) {
        const aliases = SKILLS[name];
        if (aliases === undefined) continue;
        const existing = await tx.skill.findFirst({
          where: { name: { equals: name, mode: "insensitive" } },
          select: { id: true },
        });
        const skill = existing ?? await tx.skill.create({
          data: { name, aliases },
          select: { id: true },
        });
        skillIds.add(skill.id);
      }
      if (replaceExisting && skillIds.size > 0) {
        await tx.candidateSkill.deleteMany({ where: { candidateId: current.id } });
      }
      const currentSkillIds = new Set(current.skills.map(({ skillId }) => skillId));
      const skillIdsToAdd = [...skillIds].filter(
        (skillId) => replaceExisting || !currentSkillIds.has(skillId),
      );
      if (skillIdsToAdd.length > 0) {
        extractedFields.push("skills");
        await tx.candidateSkill.createMany({
          data: skillIdsToAdd.map((skillId) => ({ candidateId: current.id, skillId })),
          skipDuplicates: true,
        });
        extractedFields.push(...skillIdsToAdd.map((skillId) => `skill:${skillId}`));
      }

      if (replaceExisting && extraction.languages.length > 0) {
        await tx.candidateLanguage.deleteMany({ where: { candidateId: current.id } });
      }
      const knownLanguages = new Set(current.languages.map(({ languageCode }) => languageCode));
      const languagesToAdd = replaceExisting
        ? extraction.languages
        : extraction.languages.filter(({ languageCode }) => !knownLanguages.has(languageCode));
      if (languagesToAdd.length > 0) {
        extractedFields.push("languages");
        await tx.candidateLanguage.createMany({
          data: languagesToAdd.map((language) => ({ candidateId: current.id, ...language })),
          skipDuplicates: true,
        });
        extractedFields.push(...languagesToAdd.map(({ languageCode }) => `language:${languageCode}`));
      }

      const experienceKeys = new Set(current.experiences.map(experienceKey));
      const experiencesToAdd = replaceExisting
        ? extraction.experiences
        : extraction.experiences.filter((experience) => !experienceKeys.has(experienceKey(experience)));
      if (replaceExisting && extraction.experiences.length > 0) {
        await tx.experience.deleteMany({ where: { candidateId: current.id } });
      }
      if (experiencesToAdd.length > 0) {
        extractedFields.push("experiences");
        for (const experience of experiencesToAdd) {
          const created = await tx.experience.create({
            data: { candidateId: current.id, ...experience },
            select: { id: true },
          });
          extractedFields.push(`experience:${created.id}`);
        }
      }

      const educationKeys = new Set(current.educations.map(educationKey));
      const educationsToAdd = replaceExisting
        ? extraction.educations
        : extraction.educations.filter((education) => !educationKeys.has(educationKey(education)));
      if (replaceExisting && extraction.educations.length > 0) {
        await tx.education.deleteMany({ where: { candidateId: current.id } });
      }
      if (educationsToAdd.length > 0) {
        extractedFields.push("educations");
        for (const education of educationsToAdd) {
          const created = await tx.education.create({
            data: { candidateId: current.id, ...education },
            select: { id: true },
          });
          extractedFields.push(`education:${created.id}`);
        }
      }

      await tx.cV.updateMany({
        where: { candidateId: current.id, isActive: true },
        data: { isActive: false },
      });
      await tx.cV.create({
        data: {
          candidateId: current.id,
          fileName: parsed.data.cv.name.replace(/^.*[\\/]/, "").slice(0, 255) || "CV.pdf",
          fileUrl: key,
          parsedText: extraction.text.slice(0, 8000),
          extractedFields,
        },
      });
    });
  } catch (error) {
    if (storedKey) await deletePrivateCandidateCv(storedKey);
    if (error instanceof AppError) return { message: error.message };
    throw error;
  }

  revalidatePath("/candidate/cv");
  revalidatePath("/candidate/matches");
  return {
    ok: true,
    message: "Votre CV a été enregistré. Vérifiez les informations détectées et complétez celles qui manquent.",
    summary: {
      profession: Boolean(extraction.professionName),
      place: Boolean(extraction.placeName),
      education: Boolean(extraction.educationLevel),
      skills: extraction.skillNames.length,
      languages: extraction.languages.length,
      experiences: extraction.experiences.length,
      educations: extraction.educations.length,
    },
  };
}

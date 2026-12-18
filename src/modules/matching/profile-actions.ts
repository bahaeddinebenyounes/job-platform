"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { EDUCATION_LEVELS } from "@/modules/employer/jobs/constants";
import { resolvePlaceName, resolveProfessionName } from "@/modules/employer/jobs/referentials";
import { LANGUAGE_CODES, LANGUAGE_LEVELS } from "./languages";

export type ProfileSaveState = { message?: string; ok?: boolean };

const profileSchema = z.object({
  headline: z.string().trim().max(100).optional(),
  bio: z.string().trim().max(2000).optional(),
  professionName: z.string().trim().max(60).optional().transform((value) => value || undefined),
  placeName: z.string().trim().max(80).optional().transform((value) => value || undefined),
  educationLevel: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.enum(EDUCATION_LEVELS).optional(),
  ),
  visibility: z.enum(["HIDDEN", "APPLICANTS_ONLY", "SEARCHABLE"]),
});

export async function saveMatchingProfileAction(
  _previousState: ProfileSaveState,
  formData: FormData,
): Promise<ProfileSaveState> {
  const user = await requireRole("CANDIDATE");
  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (!profile) return { message: "Profil candidat introuvable." };

  const parsed = profileSchema.safeParse({
    headline: String(formData.get("headline") ?? ""),
    bio: String(formData.get("bio") ?? ""),
    professionName: String(formData.get("professionName") ?? ""),
    placeName: String(formData.get("placeName") ?? ""),
    educationLevel: String(formData.get("educationLevel") ?? ""),
    visibility: String(formData.get("visibility") ?? ""),
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Données invalides." };

  let placeId: string | null = null;
  if (parsed.data.placeName) {
    const place = await resolvePlaceName(parsed.data.placeName);
    if (!place.ok) return { message: place.message };
    placeId = place.id;
  }

  const professionId = parsed.data.professionName
    ? await resolveProfessionName(parsed.data.professionName)
    : null;
  const languages = LANGUAGE_CODES.flatMap((languageCode) => {
    const level = z.enum(LANGUAGE_LEVELS).safeParse(
      String(formData.get(`lang_${languageCode}`) ?? ""),
    );
    return level.success ? [{ languageCode, level: level.data }] : [];
  });

  await prisma.$transaction([
    prisma.candidateProfile.update({
      where: { id: profile.id },
      data: {
        headline: parsed.data.headline || null,
        bio: parsed.data.bio || null,
        professionId,
        placeId,
        educationLevel: parsed.data.educationLevel ?? null,
        profileVisibility: parsed.data.visibility,
      },
    }),
    prisma.candidateLanguage.deleteMany({ where: { candidateId: profile.id } }),
    prisma.candidateLanguage.createMany({
      data: languages.map((language) => ({ candidateId: profile.id, ...language })),
    }),
  ]);

  revalidatePath("/candidate/matches");
  revalidatePath("/candidate/cv");
  return { ok: true, message: "Profil enregistré." };
}
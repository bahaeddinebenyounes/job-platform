"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export type ApplyState = { ok?: boolean; message?: string };

export async function applyToJobAction(
  _previous: ApplyState,
  formData: FormData,
): Promise<ApplyState> {
  const user = await requireRole("CANDIDATE");
  const jobId = String(formData.get("jobId") ?? "");
  if (!jobId) return { message: "Offre introuvable." };

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: user.id },
    select: { id: true, cvs: { where: { isActive: true }, take: 1, select: { id: true } } },
  });
  if (!profile) return { message: "Profil candidat introuvable." };

  const job = await prisma.job.findFirst({
    where: {
      id: jobId,
      status: "PUBLISHED",
      OR: [{ deadline: null }, { deadline: { gte: new Date() } }],
    },
    select: { id: true },
  });
  if (!job) return { message: "Cette offre n'est plus disponible." };

  const existing = await prisma.application.findFirst({
    where: { jobId, candidateId: profile.id },
    select: { id: true },
  });
  if (existing) return { ok: true, message: "Vous avez déjà postulé à cette offre." };

  try {
    await prisma.application.create({
      data: {
        jobId,
        candidateId: profile.id,
        // cvId: profile.cvs[0]?.id,   // ADAPTER : si le modèle Application a un lien vers le CV
        // status: "SUBMITTED",        // ADAPTER : seulement si le statut n'a pas de valeur par défaut
      },
    });
  } catch {
    return { message: "Impossible d'envoyer votre candidature. Réessayez." };
  }

  revalidatePath("/candidate/matches");
  revalidatePath("/candidate/applications"); // ADAPTER : route de « My applications »
  return { ok: true, message: "Candidature envoyée." };
}
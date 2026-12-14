"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { SKILLS } from "@/modules/matching/skill-catalog";

export type CvState = { error?: string; success?: boolean };

const CV_PATH = "/candidate/cv";
const clean = (value: string) => value.trim() || null;

function normalizeSkillName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

async function getCandidateId(): Promise<string | null> {
  const session = await auth();
  if (!session?.user || session.user.role !== "CANDIDATE") return null;
  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });
  return profile?.id ?? null;
}

function parsePeriod(startRaw: string, endRaw: string, isCurrent: boolean) {
  const startDate = new Date(startRaw);
  if (!startRaw || isNaN(startDate.getTime())) {
    return { error: "La date de début est invalide." } as const;
  }
  if (isCurrent) return { startDate, endDate: null } as const;

  const endDate = new Date(endRaw);
  if (!endRaw || isNaN(endDate.getTime())) {
    return { error: "Indiquez une date de fin, sauf si cette activité est en cours." } as const;
  }
  if (endDate < startDate) {
    return { error: "La date de fin doit être postérieure à la date de début." } as const;
  }
  return { startDate, endDate } as const;
}

function parseOptionalPeriod(startRaw: string, endRaw: string, isCurrent: boolean) {
  const startDate = startRaw ? new Date(startRaw) : null;
  const endDate = endRaw ? new Date(endRaw) : null;
  if (startRaw && (!startDate || isNaN(startDate.getTime()))) {
    return { error: "La date de début est invalide." } as const;
  }
  if (endRaw && (!endDate || isNaN(endDate.getTime()))) {
    return { error: "La date de fin est invalide." } as const;
  }
  if (startDate && endDate && endDate < startDate) {
    return { error: "La date de fin doit être postérieure à la date de début." } as const;
  }
  return { startDate, endDate: isCurrent ? null : endDate, isCurrent } as const;
}

/* ---------- Skills ---------- */

const skillSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Saisissez une compétence.")
    .max(50, "Le nom de la compétence ne doit pas dépasser 50 caractères."),
  level: z.coerce.number().int().min(1).max(4),
});

export async function addSkillAction(
  _prev: CvState,
  formData: FormData
): Promise<CvState> {
  const candidateId = await getCandidateId();
  if (!candidateId) return { error: "Action réservée aux candidats connectés." };

  const parsed = skillSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    level: String(formData.get("level") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const name = parsed.data.name.replace(/\s+/g, " ");
  const normalizedName = normalizeSkillName(name);
  const catalogName = Object.entries(SKILLS).find(([skillName, aliases]) =>
    [skillName, ...aliases].some((alias) => normalizeSkillName(alias) === normalizedName),
  )?.[0];
  if (!catalogName) {
    return { error: "Cette compétence ne figure pas dans le référentiel." };
  }

  // Case-insensitive lookup so "React" and "react" share one Skill row
  const skill =
    (await prisma.skill.findFirst({
      where: { name: { equals: catalogName, mode: "insensitive" } },
    })) ?? (await prisma.skill.create({
      data: { name: catalogName, aliases: SKILLS[catalogName] },
    }));

  await prisma.candidateSkill.upsert({
    where: { candidateId_skillId: { candidateId, skillId: skill.id } },
    update: { level: parsed.data.level },
    create: { candidateId, skillId: skill.id, level: parsed.data.level },
  });

  revalidatePath(CV_PATH);
  return { success: true };
}

export async function removeSkillAction(formData: FormData): Promise<void> {
  const candidateId = await getCandidateId();
  if (!candidateId) return;

  const skillId = String(formData.get("skillId") ?? "");
  await prisma.candidateSkill.deleteMany({ where: { candidateId, skillId } });

  revalidatePath(CV_PATH);
}

/* ---------- Experience ---------- */

const experienceSchema = z.object({
  title: z.string().trim().min(1, "Saisissez l’intitulé du poste.").max(100),
  companyName: z.string().trim().min(1, "Saisissez le nom de l’entreprise.").max(100),
  location: z.string().trim().max(100),
  description: z.string().trim().max(2000, "La description ne doit pas dépasser 2 000 caractères."),
});

export async function addExperienceAction(
  _prev: CvState,
  formData: FormData
): Promise<CvState> {
  const candidateId = await getCandidateId();
  if (!candidateId) return { error: "Action réservée aux candidats connectés." };

  const parsed = experienceSchema.safeParse({
    title: String(formData.get("title") ?? ""),
    companyName: String(formData.get("companyName") ?? ""),
    location: String(formData.get("location") ?? ""),
    description: String(formData.get("description") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const period = parsePeriod(
    String(formData.get("startDate") ?? ""),
    String(formData.get("endDate") ?? ""),
    formData.get("isCurrent") === "on"
  );
  if ("error" in period) return { error: period.error };

  await prisma.experience.create({
    data: {
      candidateId,
      title: parsed.data.title,
      companyName: parsed.data.companyName,
      location: clean(parsed.data.location),
      description: clean(parsed.data.description),
      startDate: period.startDate,
      endDate: period.endDate,
      isCurrent: period.endDate === null,
    },
  });

  revalidatePath(CV_PATH);
  return { success: true };
}

export async function updateExperienceAction(
  _prev: CvState,
  formData: FormData
): Promise<CvState> {
  const candidateId = await getCandidateId();
  if (!candidateId) return { error: "Action réservée aux candidats connectés." };

  const parsed = z.object({
    id: z.string().min(1),
    title: z.string().trim().min(1, "Saisissez l’intitulé du poste.").max(100),
    companyName: z.string().trim().max(100),
    location: z.string().trim().max(100),
    description: z.string().trim().max(2000),
  }).safeParse({
    id: String(formData.get("id") ?? ""),
    title: String(formData.get("title") ?? ""),
    companyName: String(formData.get("companyName") ?? ""),
    location: String(formData.get("location") ?? ""),
    description: String(formData.get("description") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Données invalides." };

  const period = parseOptionalPeriod(
    String(formData.get("startDate") ?? ""),
    String(formData.get("endDate") ?? ""),
    formData.get("isCurrent") === "on",
  );
  if ("error" in period) return { error: period.error };

  const updated = await prisma.experience.updateMany({
    where: { id: parsed.data.id, candidateId },
    data: {
      title: parsed.data.title,
      companyName: parsed.data.companyName,
      location: clean(parsed.data.location),
      description: clean(parsed.data.description),
      ...period,
    },
  });
  if (updated.count === 0) return { error: "Cette expérience n’existe plus." };
  revalidatePath(CV_PATH);
  return { success: true };
}

export async function deleteExperienceAction(formData: FormData): Promise<void> {
  const candidateId = await getCandidateId();
  if (!candidateId) return;

  const id = String(formData.get("id") ?? "");
  await prisma.experience.deleteMany({ where: { id, candidateId } });

  revalidatePath(CV_PATH);
}

/* ---------- Education ---------- */

const educationSchema = z.object({
  degree: z.string().trim().min(1, "Saisissez le diplôme.").max(100),
  field: z.string().trim().max(100),
  school: z.string().trim().min(1, "Saisissez le nom de l’établissement.").max(100),
  description: z.string().trim().max(2000, "La description ne doit pas dépasser 2 000 caractères."),
});

export async function addEducationAction(
  _prev: CvState,
  formData: FormData
): Promise<CvState> {
  const candidateId = await getCandidateId();
  if (!candidateId) return { error: "Action réservée aux candidats connectés." };

  const parsed = educationSchema.safeParse({
    degree: String(formData.get("degree") ?? ""),
    field: String(formData.get("field") ?? ""),
    school: String(formData.get("school") ?? ""),
    description: String(formData.get("description") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const period = parsePeriod(
    String(formData.get("startDate") ?? ""),
    String(formData.get("endDate") ?? ""),
    formData.get("isCurrent") === "on"
  );
  if ("error" in period) return { error: period.error };

  await prisma.education.create({
    data: {
      candidateId,
      degree: parsed.data.degree,
      field: clean(parsed.data.field),
      school: parsed.data.school,
      description: clean(parsed.data.description),
      startDate: period.startDate,
      endDate: period.endDate,
      isCurrent: period.endDate === null,
    },
  });

  revalidatePath(CV_PATH);
  return { success: true };
}

export async function updateEducationAction(
  _prev: CvState,
  formData: FormData
): Promise<CvState> {
  const candidateId = await getCandidateId();
  if (!candidateId) return { error: "Action réservée aux candidats connectés." };

  const parsed = z.object({
    id: z.string().min(1),
    degree: z.string().trim().min(1, "Saisissez le diplôme.").max(100),
    field: z.string().trim().max(100),
    school: z.string().trim().max(100),
    description: z.string().trim().max(2000),
  }).safeParse({
    id: String(formData.get("id") ?? ""),
    degree: String(formData.get("degree") ?? ""),
    field: String(formData.get("field") ?? ""),
    school: String(formData.get("school") ?? ""),
    description: String(formData.get("description") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Données invalides." };

  const period = parseOptionalPeriod(
    String(formData.get("startDate") ?? ""),
    String(formData.get("endDate") ?? ""),
    formData.get("isCurrent") === "on",
  );
  if ("error" in period) return { error: period.error };

  const updated = await prisma.education.updateMany({
    where: { id: parsed.data.id, candidateId },
    data: {
      degree: parsed.data.degree,
      field: clean(parsed.data.field),
      school: parsed.data.school,
      description: clean(parsed.data.description),
      ...period,
    },
  });
  if (updated.count === 0) return { error: "Cette formation n’existe plus." };
  revalidatePath(CV_PATH);
  return { success: true };
}

export async function deleteEducationAction(formData: FormData): Promise<void> {
  const candidateId = await getCandidateId();
  if (!candidateId) return;

  const id = String(formData.get("id") ?? "");
  await prisma.education.deleteMany({ where: { id, candidateId } });

  revalidatePath(CV_PATH);
}
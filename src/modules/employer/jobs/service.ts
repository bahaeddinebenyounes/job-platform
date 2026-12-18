import type { JobStatus } from "@/generated/prisma/client";
import { AppError, notFound } from "@/lib/errors";
import { jobRepository as repo } from "./repository";
import type { JobInput } from "./schemas";
import type { JobData } from "./repository";
import { resolveOrCreateSkills, resolveProfessionName } from "./referentials";

// Transforme le texte saisi (métier, compétences) en identifiants, en créant ce qui manque.
async function toJobData({ professionName, skillNames, ...d }: JobInput): Promise<JobData> {
  if (d.placeId && !(await repo.placeExists(d.placeId)))
    throw new AppError(400, "INVALID_PLACE", "Localisation invalide");
  const professionId = professionName
    ? ((await resolveProfessionName(professionName)) ?? undefined) : undefined;
  return { ...d, professionId, skillIds: await resolveOrCreateSkills(skillNames) };
}

export const listJobs = (companyId: string, f: { q?: string; status?: JobStatus }) =>
  repo.list(companyId, f);
export const getReferentials = () => repo.referentials();

export async function getJob(companyId: string, id: string) {
  const job = await repo.findOwned(companyId, id);
  if (!job) throw notFound(); // inexistante OU appartenant à une autre entreprise
  return job;
}

export async function createJob(companyId: string, input: JobInput) {
  return repo.create(companyId, await toJobData(input));
}

export async function updateJob(companyId: string, id: string, input: JobInput) {
  await getJob(companyId, id); // vérifier l'accès avant de créer métier/compétences
  const job = await repo.update(companyId, id, await toJobData(input));
  if (!job) throw notFound();
  return job;
}

export async function changeJobStatus(
  companyId: string,
  id: string,
  intent: "publish" | "unpublish" | "close",
) {
  const job = await getJob(companyId, id);
  if (intent === "publish") {
    if (job.deadline && job.deadline < new Date())
      throw new AppError(400, "DEADLINE_PASSED", "La date limite est dépassée : modifiez-la avant de publier");
    return repo.setStatus(companyId, id, "PUBLISHED", job.publishedAt ?? new Date());
  }
  return repo.setStatus(companyId, id, intent === "unpublish" ? "DRAFT" : "CLOSED");
}

export async function deleteJob(companyId: string, id: string) {
  if ((await repo.countApplications(companyId, id)) > 0)
    throw new AppError(409, "HAS_APPLICATIONS", "Cette offre a des candidatures : clôturez-la au lieu de la supprimer");
  const res = await repo.delete(companyId, id);
  if (res.count === 0) throw notFound();
}
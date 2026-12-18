import Link from "next/link";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { recommendJobs } from "@/modules/matching/jobs-service";
import {
  CONTRACT_LABELS, CONTRACT_TYPES, WORK_MODES, WORK_MODE_LABELS,
} from "@/modules/employer/jobs/constants";
import { ApplyButton } from "./apply-button";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;
const TOP = 5;
const card = "rounded-xl border border-line bg-surface p-4";
const field = "rounded-lg border border-line bg-surface px-3 py-2 text-sm";

type Search = { q?: string; ville?: string; contrat?: string; mode?: string; page?: string };

export default async function OffersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireRole("CANDIDATE");
  const sp = await searchParams;

  const q = sp.q?.trim() ?? "";
  const ville = sp.ville ?? "";
  const contrat = CONTRACT_TYPES.find((c) => c === sp.contrat);
  const mode = WORK_MODES.find((m) => m === sp.mode);
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);
  const filtering = Boolean(q || ville || contrat || mode);

  // Les recommandations sont masquées pendant une recherche
  const reco = filtering ? null : await recommendJobs(user.id, TOP);
  const top = reco?.ranked ?? [];

  const where: Prisma.JobWhereInput = {
    status: "PUBLISHED",
    OR: [{ deadline: null }, { deadline: { gte: new Date() } }],
    ...(q ? { title: { contains: q, mode: "insensitive" } } : {}),
    ...(ville ? { placeId: ville } : {}),
    ...(contrat ? { contractType: contrat } : {}),
    ...(mode ? { workMode: mode } : {}),
    ...(top.length ? { id: { notIn: top.map((r) => r.job.id) } } : {}),
  };

  const [jobs, total, places, profile] = await Promise.all([
    prisma.job.findMany({
      where,
      orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { company: true, place: true },
    }),
    prisma.job.count({ where }),
    prisma.place.findMany({ orderBy: { name: "asc" } }),
    prisma.candidateProfile.findUnique({
      where: { userId: user.id },
      select: { applications: { select: { jobId: true } } },
    }),
  ]);

  const applied = new Set(profile?.applications.map((a) => a.jobId));
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageHref = (n: number) => ({
    pathname: "/candidate/matches",
    query: { ...sp, page: String(n) },
  });

  const notice = !reco ? null
    : reco.profileMissing ? "Profil candidat introuvable."
    : reco.profileEmpty ? "Complétez votre profil pour recevoir des recommandations."
    : reco.engine === "unavailable" ? "Recommandations momentanément indisponibles."
    : null;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Offres</h1>
        <Link href="/candidate/cv" className="text-sm text-brand hover:underline">
          Compléter mon profil de matching
        </Link>
      </div>

      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Titre du poste" className={field} />
        <select name="ville" defaultValue={ville} className={field}>
          <option value="">Toutes les villes</option>
          {places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select name="contrat" defaultValue={contrat ?? ""} className={field}>
          <option value="">Tous les contrats</option>
          {CONTRACT_TYPES.map((c) => <option key={c} value={c}>{CONTRACT_LABELS[c]}</option>)}
        </select>
        <select name="mode" defaultValue={mode ?? ""} className={field}>
          <option value="">Tous les modes</option>
          {WORK_MODES.map((m) => <option key={m} value={m}>{WORK_MODE_LABELS[m]}</option>)}
        </select>
        <button className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white">Filtrer</button>
        {filtering && <Link href="/candidate/matches" className="self-center text-sm text-muted">Effacer</Link>}
      </form>

      {notice && <p className={`${card} text-sm text-muted`}>{notice}</p>}

      {page === 1 && top.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Recommandées pour vous</h2>
          {top.map(({ job, match }) => (
            <article key={job.id} className={`${card} flex justify-between gap-4`}>
              <div>
                <h3 className="font-semibold">{job.title}</h3>
                <p className="text-sm text-muted">
                  {job.company.name}{job.place ? ` · ${job.place.name}` : ""}
                </p>
                {match.matchedSkills.length > 0 && (
                  <p className="text-xs text-brand">Vous avez : {match.matchedSkills.join(", ")}</p>
                )}
                {match.missingSkills.length > 0 && (
                  <p className="text-xs text-muted">Il vous manque : {match.missingSkills.join(", ")}</p>
                )}
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className="rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand">
                  {match.score}%
                </span>
                <ApplyButton jobId={job.id} />
              </div>
            </article>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">
          {filtering ? "Résultats" : top.length ? "Autres offres" : "Toutes les offres"} ({total})
        </h2>
        {jobs.length === 0 && <p className={`${card} text-sm text-muted`}>Aucune offre à afficher.</p>}
        {jobs.map((job) => (
          <article key={job.id} className={`${card} flex justify-between gap-4`}>
            <div>
              <h3 className="font-semibold">{job.title}</h3>
              <p className="text-sm text-muted">
                {job.company.name}{job.place ? ` · ${job.place.name}` : ""}
              </p>
              <p className="text-xs text-muted">
                {CONTRACT_LABELS[job.contractType]} · {WORK_MODE_LABELS[job.workMode]}
              </p>
            </div>
            {applied.has(job.id)
              ? <span className="text-sm font-medium text-muted">Postulé</span>
              : <ApplyButton jobId={job.id} />}
          </article>
        ))}
        {pages > 1 && (
          <nav className="flex justify-between text-sm">
            {page > 1 ? <Link href={pageHref(page - 1)}>← Précédent</Link> : <span />}
            <span className="text-muted">Page {page} / {pages}</span>
            {page < pages ? <Link href={pageHref(page + 1)}>Suivant →</Link> : <span />}
          </nav>
        )}
      </section>
    </main>
  );
}
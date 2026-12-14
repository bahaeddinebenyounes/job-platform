import Link from "next/link";
import { requireRole } from "@/lib/auth/session";
import { recommendJobs } from "@/modules/matching/jobs-service";
import { ApplyButton } from "./apply-button";

export const dynamic = "force-dynamic";

const ENGINE_LABELS: Record<string, string> = {
  "lgbm-ranker-v1": "modèle appris",
};

type RankedItem = Awaited<ReturnType<typeof recommendJobs>>["ranked"][number];

export default async function CandidateMatchesPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string }>;
}) {
  const user = await requireRole("CANDIDATE");
  const { vue } = await searchParams;
  const bySociete = vue !== "liste";

  // 200 : assez pour voir les offres de toutes les sociétés (la valeur par défaut est 20)
  const { profileMissing, profileEmpty, ranked, engine } = await recommendJobs(user.id, 200);
  const modelDown = engine === "unavailable";
  const showRanking = !profileMissing && !profileEmpty && !modelDown;

  // Regroupe les offres par société. `ranked` est déjà trié par score décroissant :
  // la première offre d'un groupe est donc la meilleure de la société.
  const groups = new Map<string, { name: string; items: RankedItem[] }>(); // <- ligne corrigée
  for (const item of ranked) {
    const key = item.job.company.slug ?? item.job.company.name;
    const group = groups.get(key) ?? { name: item.job.company.name, items: [] };
    group.items.push(item);
    groups.set(key, group);
  }
  const sections = [...groups.values()].sort(
    (a, b) => b.items[0].match.score - a.items[0].match.score,
  );

  const tab = (active: boolean) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
      active ? "bg-brand text-white" : "border border-line bg-surface text-muted hover:text-brand"
    }`;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Mes correspondances</h1>
        {showRanking && (
          <p className="text-xs text-muted">
            Moteur : {ENGINE_LABELS[engine] ?? engine} · {ranked.length} offre(s) dans{" "}
            {sections.length} société(s)
          </p>
        )}
        <p className="text-sm text-muted">
          Les offres sont classées selon vos compétences, votre expérience et votre profil.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/candidate/cv" className="text-sm text-brand hover:underline">
          Compléter mon profil de matching
        </Link>
        {showRanking && ranked.length > 0 && (
          <div className="flex gap-2">
            <Link href="/candidate/matches" className={tab(bySociete)}>
              Par société
            </Link>
            <Link href="/candidate/matches?vue=liste" className={tab(!bySociete)}>
              Liste classée
            </Link>
          </div>
        )}
      </div>

      {profileMissing ? (
        <p className="rounded-xl border border-line bg-surface p-6 text-sm text-muted">
          Profil candidat introuvable.
        </p>
      ) : profileEmpty ? (
        <p className="rounded-xl border border-line bg-surface p-6 text-sm text-muted">
          Votre profil est vide. Importez votre CV ou ajoutez vos compétences, votre métier et votre
          ville pour voir des offres classées selon vous.
        </p>
      ) : modelDown ? (
        <p className="rounded-xl border border-line bg-surface p-6 text-sm text-muted">
          Le service de recommandation est momentanément indisponible. Réessayez dans un instant.
        </p>
      ) : ranked.length === 0 ? (
        <p className="rounded-xl border border-line bg-surface p-6 text-sm text-muted">
          Aucune offre publiée ne correspond pour le moment.
        </p>
      ) : bySociete ? (
        sections.map((group) => (
          <section key={group.name} className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-lg font-semibold">{group.name}</h2>
              <span className="text-xs text-muted">{group.items.length} offre(s)</span>
            </div>
            <ul className="flex flex-col gap-3">
              {group.items.map(({ job, match }) => (
                <li key={job.id} className="rounded-xl border border-line bg-surface p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-semibold">{job.title}</h3>
                      {job.place && <p className="text-sm text-muted">{job.place.name}</p>}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand">
                        {match.score}%
                      </span>
                      <ApplyButton jobId={job.id} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      ) : (
        <ul className="flex flex-col gap-3">
          {ranked.map(({ job, match }) => (
            <li key={job.id} className="rounded-xl border border-line bg-surface p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-semibold">{job.title}</h2>
                  <p className="text-sm text-muted">
                    {job.company.name}
                    {job.place ? ` · ${job.place.name}` : ""}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className="rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand">
                    {match.score}%
                  </span>
                  <ApplyButton jobId={job.id} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
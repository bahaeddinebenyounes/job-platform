import Link from "next/link";
import { notFound } from "next/navigation";
import { requireEmployerCompanyPage } from "@/lib/authz/pages";
import { AppError } from "@/lib/errors";
import { recommendCandidates } from "@/modules/matching/service";

export default async function MatchesPage({ params }: { params: Promise<{ id: string }> }) {
  const { companyId } = await requireEmployerCompanyPage();
  const { id } = await params;
  const data = await recommendCandidates(companyId, id).catch((e) => {
    if (e instanceof AppError && e.status === 404) return null;
    throw e;
  });
  if (!data) notFound();

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-5 p-6">
      <Link href="/employer/jobs" className="text-sm text-brand hover:underline">← Mes offres</Link>
      <h1 className="text-2xl font-semibold">Candidats recommandés : {data.job.title}</h1>
      <p className="text-sm text-muted">
        Suggestions calculées automatiquement : une aide à la décision, pas une décision. Le score
        est expliqué ci-dessous et n&apos;utilise aucune donnée sensible.
      </p>

      <ul className="flex flex-col gap-3">
        {data.ranked.map((r) => (
          <li key={r.id} className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">{r.headline ?? r.profession ?? "Candidat"}</p>
                <p className="text-sm text-muted">
                  {[r.profession, r.place, r.years != null && `${r.years} ans`].filter(Boolean).join(" · ")}
                </p>
              </div>
              <span className="rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand">
                {r.match.score}%
              </span>
            </div>
            <div className="mt-2 grid gap-1 text-xs sm:grid-cols-2">
              <p><span className="text-muted">Compétences communes : </span>{r.match.matchedSkills.join(", ") || "aucune"}</p>
              <p><span className="text-muted">Manquantes : </span>{r.match.missingSkills.join(", ") || "aucune"}</p>
              <p className="text-muted">
                Compétences {Math.round(r.match.components.skills * 100)}% · Expérience{" "}
                {Math.round(r.match.components.experience * 100)}% · Métier{" "}
                {Math.round(r.match.components.profession * 100)}% · Lieu{" "}
                {Math.round(r.match.components.location * 100)}% · Études{" "}
                {Math.round(r.match.components.education * 100)}% · Langues{" "}
                {Math.round(r.match.components.languages * 100)}%
              </p>
            </div>
          </li>
        ))}
        {data.ranked.length === 0 && <p className="text-sm text-muted">Aucun candidat éligible.</p>}
      </ul>
    </main>
  );
}
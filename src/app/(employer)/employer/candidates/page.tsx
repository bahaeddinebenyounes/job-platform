import Link from "next/link";
import { Search, Users, RotateCcw, MapPin, Briefcase, GraduationCap } from "lucide-react";
import { requireEmployerCompanyPage } from "@/lib/authz/pages";
import { getCandidateReferentials, searchCandidates } from "@/modules/employer/candidates/service";
import { EDUCATION_LABELS } from "@/modules/employer/jobs/constants";
import { SkillMultiSelect } from "@/components/skill-multi-select";
import { field, btnPrimary, btnGhost, card, badge, pageTitle, pageSubtitle } from "@/components/ui/styles";

export default async function CandidatesPage({ searchParams }: {
  searchParams: Promise<{ professionId?: string; placeId?: string; years?: string; skill?: string | string[] }>;
}) {
  await requireEmployerCompanyPage();
  const sp = await searchParams;
  const skillIds = [sp.skill ?? []].flat().filter(Boolean);
  const years = sp.years ? Number(sp.years) : undefined;

  const [{ professions, places, skills }, candidates] = await Promise.all([
    getCandidateReferentials(),
    searchCandidates({
      professionId: sp.professionId || undefined,
      placeId: sp.placeId || undefined,
      skillIds,
      minYears: years != null && Number.isFinite(years) ? years : undefined,
    }),
  ]);

  const hasFilters = Boolean(sp.professionId || sp.placeId || sp.years || skillIds.length > 0);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <header>
        <h1 className={pageTitle}>Rechercher des candidats</h1>
        <p className={pageSubtitle}>Filtrez par métier, ville, expérience et compétences.</p>
      </header>

      <form className={`${card} flex flex-col gap-4 p-5`}>
        <div className="grid gap-3 sm:grid-cols-3">
          <select name="professionId" defaultValue={sp.professionId ?? ""} className={field}>
            <option value="">Tous les métiers</option>
            {professions.map((p) => <option key={p.id} value={p.id}>{p.nameFr}</option>)}
          </select>
          <select name="placeId" defaultValue={sp.placeId ?? ""} className={field}>
            <option value="">Toutes les villes</option>
            {places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <input
            name="years" type="number" min={0} defaultValue={sp.years}
            placeholder="Expérience min. (ans)" className={field}
          />
        </div>

        <SkillMultiSelect options={skills} name="skill" defaultSelected={skillIds} label="Compétences" />

        <div className="flex flex-wrap items-center gap-3">
          <button className={btnPrimary}><Search size={16} /> Rechercher</button>
          {hasFilters && (
            <Link href="/employer/candidates" className={btnGhost}>
              <RotateCcw size={16} /> Réinitialiser
            </Link>
          )}
        </div>
      </form>

      <p className="text-sm text-muted">{candidates.length} candidat(s)</p>

      {candidates.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
          <Users size={28} className="text-muted" />
          <p className="text-sm text-muted">Aucun candidat ne correspond à votre recherche.</p>
        </div>
      )}

      <ul className="flex flex-col gap-3">
        {candidates.map((c) => (
          <li key={c.id} className={`${card} p-4 transition hover:border-brand/40`}>
            <p className="font-medium">
              {c.headline ?? c.profession?.nameFr ?? "Candidat"}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              {c.profession?.nameFr && (
                <span className="inline-flex items-center gap-1"><Briefcase size={13} />{c.profession.nameFr}</span>
              )}
              {c.place?.name && (
                <span className="inline-flex items-center gap-1"><MapPin size={13} />{c.place.name}</span>
              )}
              {c.yearsExperience != null && <span>{c.yearsExperience} ans d&apos;expérience</span>}
              {c.educationLevel && (
                <span className="inline-flex items-center gap-1">
                  <GraduationCap size={13} />{EDUCATION_LABELS[c.educationLevel]}
                </span>
              )}
            </div>
            {c.skills.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {c.skills.map((s) => (
                  <span key={s.skill.name} className={`${badge} bg-brand-soft text-brand`}>
                    {s.skill.name}
                  </span>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
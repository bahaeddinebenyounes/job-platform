import { prisma } from "@/lib/prisma";
import { EDUCATION_LABELS, EDUCATION_LEVELS } from "@/modules/employer/jobs/constants";
import { LANGUAGE_CODES, LANGUAGE_LEVELS } from "@/modules/matching/languages";
import { saveMatchingProfileAction } from "@/modules/matching/profile-actions";

export default async function MatchingProfileForm({ userId }: { userId: string }) {
  const profile = await prisma.candidateProfile.findUnique({
    where: { userId },
    include: {
      profession: { select: { nameFr: true } },
      languages: { select: { languageCode: true, level: true } },
    },
  });
  if (!profile) return null;

  const [professions, places] = await Promise.all([
    prisma.profession.findMany({ orderBy: { nameFr: "asc" }, select: { nameFr: true } }),
    prisma.place.findMany({
      orderBy: [{ governorate: "asc" }, { name: "asc" }],
      select: { id: true, name: true, governorate: true },
    }),
  ]);
  const languageLevels = new Map(
    profile.languages.map(({ languageCode, level }) => [languageCode, level]),
  );
  const controlClass = "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm";

  return (
    <section id="profil" className="flex scroll-mt-24 flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-sm">
      <div>
        <h2 className="text-lg font-semibold">Profil de matching</h2>
        <p className="mt-1 text-sm text-muted">
          Ces informations structurées servent à calculer vos correspondances. L’import du CV
          complète les champs vides sans remplacer vos choix.
        </p>
      </div>
      <form id="matching-profile-form" action={saveMatchingProfileAction} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm">
          Métier
          <input
            name="professionName"
            list="matching-professions"
            maxLength={60}
            defaultValue={profile.profession?.nameFr ?? ""}
            className={controlClass}
          />
          <datalist id="matching-professions">
            {professions.map(({ nameFr }) => <option key={nameFr} value={nameFr} />)}
          </datalist>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Ville
          <select name="placeId" defaultValue={profile.placeId ?? ""} className={controlClass}>
            <option value="">Choisir une ville</option>
            {places.map((place) => (
              <option key={place.id} value={place.id}>
                {place.name} ({place.governorate})
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Niveau d&apos;études
          <select name="educationLevel" defaultValue={profile.educationLevel ?? ""} className={controlClass}>
            <option value="">Non renseigné</option>
            {EDUCATION_LEVELS.map((level) => (
              <option key={level} value={level}>{EDUCATION_LABELS[level]}</option>
            ))}
          </select>
        </label>

        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-medium">Langues</legend>
          {LANGUAGE_CODES.map((code) => (
            <label key={code} className="flex flex-col gap-1 text-sm">
              {code.toUpperCase()}
              <select
                name={`lang_${code}`}
                defaultValue={languageLevels.get(code) ?? ""}
                className={controlClass}
              >
                <option value="">—</option>
                {LANGUAGE_LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
              </select>
            </label>
          ))}
        </fieldset>

        <label className="flex flex-col gap-1 text-sm">
          Visibilité du profil
          <select name="visibility" defaultValue={profile.profileVisibility} className={controlClass}>
            <option value="HIDDEN">Masqué</option>
            <option value="APPLICANTS_ONLY">Visible seulement aux entreprises où je postule</option>
            <option value="SEARCHABLE">Visible dans la recherche des recruteurs</option>
          </select>
        </label>

      </form>
    </section>
  );
}

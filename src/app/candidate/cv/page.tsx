import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  removeSkillAction,
  deleteExperienceAction,
  deleteEducationAction,
} from "./actions";
import SkillForm from "./SkillForm";
import ExperienceForm from "./ExperienceForm";
import EducationForm from "./EducationForm";
import MatchingProfileForm from "@/components/candidate/MatchingProfileForm";
import CvUploadForm from "@/components/candidate/CvUploadForm";

const LEVELS = ["", "Débutant", "Intermédiaire", "Avancé", "Expert"];

function formatMonth(date: Date) {
  return date.toLocaleDateString("fr-FR", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatPeriod(start: Date, end: Date | null, isCurrent: boolean) {
  return `${formatMonth(start)} – ${isCurrent || !end ? "En cours" : formatMonth(end)}`;
}

export default async function CvPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
    include: {
      profession: { select: { nameFr: true } },
      place: { select: { name: true } },
      skills: { include: { skill: true }, orderBy: { level: "desc" } },
      languages: { select: { languageCode: true, level: true } },
      experiences: { orderBy: { startDate: "desc" } },
      educations: { orderBy: { startDate: "desc" } },
    },
  });
  if (!profile) redirect("/");

  const checklist = [
    { label: "Métier", href: "#profil", complete: Boolean(profile.professionId) },
    { label: "Ville", href: "#profil", complete: Boolean(profile.placeId) },
    { label: "Études", href: "#profil", complete: Boolean(profile.educationLevel) },
    { label: "Langues", href: "#profil", complete: profile.languages.length > 0 },
    { label: "Compétences", href: "#competences", complete: profile.skills.length > 0 },
    { label: "Expérience", href: "#experience", complete: profile.experiences.length > 0 },
    { label: "Formation", href: "#formation", complete: profile.educations.length > 0 },
  ];
  const completedCount = checklist.filter(({ complete }) => complete).length;
  const completion = Math.round((completedCount / checklist.length) * 100);
  const missing = checklist.filter(({ complete }) => !complete);

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-5 p-4 pb-24 sm:p-6">
      <div>
        <h1 className="text-2xl font-semibold">Mon CV</h1>
        <p className="text-sm text-muted">
          Complétez votre profil et vos expériences pour recevoir des recommandations d’emploi pertinentes.
        </p>
      </div>

      <CvUploadForm />

      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
        <div className="flex flex-wrap gap-2 text-sm">
          {["Importer", "Vérifier", "Enregistrer"].map((step, index) => (
            <span
              key={step}
              className={`rounded-full px-3 py-1 ${index === 0 ? "bg-brand-soft font-medium text-brand" : "bg-page text-muted"}`}
            >
              {index + 1} {step}
            </span>
          ))}
        </div>
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-medium">Profil complété</span>
          <span className="text-muted">{completion}%</span>
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-page"
          role="progressbar"
          aria-label="Complétion du profil"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={completion}
        >
          <div className="h-full rounded-full bg-brand" style={{ width: `${completion}%` }} />
        </div>
        {missing.length > 0 ? (
          <p className="text-sm text-muted">
            À compléter : {missing.map(({ label, href }, index) => (
              <span key={href + label}>
                {index > 0 ? ", " : ""}
                <a className="text-brand underline-offset-2 hover:underline" href={href}>{label}</a>
              </span>
            ))}
          </p>
        ) : (
          <p className="text-sm text-brand">Toutes les sections principales sont renseignées.</p>
        )}
      </section>

      <MatchingProfileForm userId={session.user.id} />

      <section id="competences" className="flex scroll-mt-24 flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold">Compétences</h2>
          <p className="mt-1 text-sm text-muted">Les compétences du référentiel servent au calcul de vos correspondances.</p>
        </div>

        {profile.skills.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {profile.skills.map((cs) => (
              <li
                key={cs.skillId}
                className="flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-sm font-medium text-brand"
              >
                <span>
                  {cs.skill.name}
                  {cs.level ? ` · ${LEVELS[cs.level]}` : ""}
                </span>
                <form action={removeSkillAction}>
                  <input type="hidden" name="skillId" value={cs.skillId} />
                  <button
                    type="submit"
                    aria-label={`Supprimer ${cs.skill.name}`}
                    className="text-brand/60 transition hover:text-red-600"
                  >
                    ×
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
        {profile.skills.length === 0 && (
          <p className="text-sm text-muted">Aucune compétence renseignée pour le moment.</p>
        )}

        <div className="border-t border-line pt-4">
          <SkillForm />
        </div>
      </section>

      <section id="experience" className="flex scroll-mt-24 flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold">Expérience professionnelle</h2>
          <p className="mt-1 text-sm text-muted">Vos postes et missions renforcent la pertinence du matching.</p>
        </div>

        {profile.experiences.map((exp) => (
          <div
            key={exp.id}
            className="flex flex-col gap-1 rounded-lg border border-line p-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-medium">{exp.title}</p>
                <p className="text-sm">
                  {exp.companyName}
                  {exp.location ? ` · ${exp.location}` : ""}
                </p>
                <p className="text-sm text-muted">
                  {formatPeriod(exp.startDate, exp.endDate, exp.isCurrent)}
                </p>
              </div>
              <form action={deleteExperienceAction}>
                <input type="hidden" name="id" value={exp.id} />
                <button
                  type="submit"
                  className="text-sm text-muted transition hover:text-red-600"
                >
                  Supprimer
                </button>
              </form>
            </div>
            {exp.description && (
              <p className="whitespace-pre-line text-sm">{exp.description}</p>
            )}
          </div>
        ))}
        {profile.experiences.length === 0 && (
          <p className="text-sm text-muted">Aucune expérience renseignée pour le moment.</p>
        )}

        <details className="border-t border-line pt-4">
          <summary className="min-h-11 cursor-pointer py-2 font-medium text-brand focus-visible:outline">
            Ajouter une expérience
          </summary>
          <ExperienceForm />
        </details>
      </section>

      <section id="formation" className="flex scroll-mt-24 flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold">Formation</h2>
          <p className="mt-1 text-sm text-muted">Ajoutez vos diplômes et établissements.</p>
        </div>

        {profile.educations.map((edu) => (
          <div
            key={edu.id}
            className="flex flex-col gap-1 rounded-lg border border-line p-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-medium">
                  {edu.degree}
                  {edu.field ? `, ${edu.field}` : ""}
                </p>
                <p className="text-sm">{edu.school}</p>
                <p className="text-sm text-muted">
                  {formatPeriod(edu.startDate, edu.endDate, edu.isCurrent)}
                </p>
              </div>
              <form action={deleteEducationAction}>
                <input type="hidden" name="id" value={edu.id} />
                <button
                  type="submit"
                  className="text-sm text-muted transition hover:text-red-600"
                >
                  Supprimer
                </button>
              </form>
            </div>
            {edu.description && (
              <p className="whitespace-pre-line text-sm">{edu.description}</p>
            )}
          </div>
        ))}
        {profile.educations.length === 0 && (
          <p className="text-sm text-muted">Aucune formation renseignée pour le moment.</p>
        )}

        <details className="border-t border-line pt-4">
          <summary className="min-h-11 cursor-pointer py-2 font-medium text-brand focus-visible:outline">
            Ajouter une formation
          </summary>
          <EducationForm />
        </details>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 p-3 shadow-lg backdrop-blur sm:p-4">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <p className="hidden text-sm text-muted sm:block">Vérifiez les informations de votre profil.</p>
          <button
            type="submit"
            form="matching-profile-form"
            className="min-h-11 w-full rounded-lg bg-brand px-5 py-2 text-sm font-medium text-white transition hover:bg-brand-hover focus-visible:outline sm:ml-auto sm:w-auto"
          >
            Enregistrer le profil
          </button>
        </div>
      </div>
    </main>
  );
}
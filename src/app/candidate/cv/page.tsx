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
import ExperienceEditForm from "./ExperienceEditForm";
import EducationEditForm from "./EducationEditForm";
import MatchingProfileForm from "@/components/candidate/MatchingProfileForm";
import CvUploadForm from "@/components/candidate/CvUploadForm";
import {
  parseEducation,
  parseExperiences,
  parseSkills,
  splitSections,
} from "@/modules/matching/cv-sections";
import { SKILLS } from "@/modules/matching/skill-catalog";

const LEVELS = ["", "Débutant", "Intermédiaire", "Avancé", "Expert"];

function formatMonth(date: Date) {
  return date.toLocaleDateString("fr-FR", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatPeriod(start: Date | null, end: Date | null, isCurrent: boolean) {
  if (start && end) return `${formatMonth(start)} – ${formatMonth(end)}`;
  if (isCurrent) return `${start ? `${formatMonth(start)} – ` : ""}En cours`;
  if (start) return `Depuis ${formatMonth(start)}`;
  if (end) return `Jusqu’à ${formatMonth(end)}`;
  return "Dates non précisées";
}

function normalizeSourceValue(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function sourceDate(value: Date | null): string {
  return value?.toISOString().slice(0, 10) ?? "";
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
      cvs: {
        where: { isActive: true },
        orderBy: { uploadedAt: "desc" },
        take: 1,
        select: { extractedFields: true, parsedText: true },
      },
    },
  });
  if (!profile) redirect("/");

  const catalogSkills = profile.skills.filter(({ skill }) =>
    Object.prototype.hasOwnProperty.call(SKILLS, skill.name),
  );
  const rawCvFields = profile.cvs[0]?.extractedFields;
  const cvFields = Array.isArray(rawCvFields)
    ? rawCvFields.filter((field): field is string => typeof field === "string")
    : [];
  const cvTextSections = splitSections(profile.cvs[0]?.parsedText ?? "");
  const cvSkills = new Set(
    parseSkills(cvTextSections.skills),
  );
  const hasSpecificSkillTags = cvFields.some((field) => field.startsWith("skill:"));
  const cvExperienceKeys = new Set(
    parseExperiences(cvTextSections.experiences).map((experience) =>
      [
        normalizeSourceValue(experience.title),
        normalizeSourceValue(experience.companyName),
        sourceDate(experience.startDate),
      ].join("|"),
    ),
  );
  const cvEducationKeys = new Set(
    parseEducation(cvTextSections.education).educations.map((education) =>
      [
        normalizeSourceValue(education.degree),
        normalizeSourceValue(education.school),
        sourceDate(education.startDate ?? education.endDate),
      ].join("|"),
    ),
  );
  const checklist = [
    { label: "Métier", href: "#profil", complete: Boolean(profile.professionId) },
    { label: "Ville", href: "#profil", complete: Boolean(profile.placeId) },
    { label: "Études", href: "#profil", complete: Boolean(profile.educationLevel) },
    { label: "Langues", href: "#profil", complete: profile.languages.length > 0 },
    { label: "Compétences", href: "#competences", complete: catalogSkills.length > 0 },
    { label: "Expérience", href: "#experience", complete: profile.experiences.length > 0 },
    { label: "Formation", href: "#formation", complete: profile.educations.length > 0 },
  ];
  const completedCount = checklist.filter(({ complete }) => complete).length;
  const completion = Math.round((completedCount / checklist.length) * 100);
  const missing = checklist.filter(({ complete }) => !complete);
  let activeStep = 0;
  if (profile.cvs.length > 0) {
    activeStep = completedCount === checklist.length ? 2 : 1;
  }
  const hasExistingProfile = Boolean(
    profile.headline?.trim() ||
    profile.bio?.trim() ||
    profile.professionId ||
    profile.placeId ||
    profile.educationLevel ||
    profile.languages.length ||
    catalogSkills.length ||
    profile.experiences.length ||
    profile.educations.length
  );

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-5 p-4 pb-24 sm:p-6">
      <div>
        <h1 className="text-2xl font-semibold">Mon CV</h1>
        <p className="text-sm text-muted">
          Complétez votre profil et vos expériences pour recevoir des recommandations d’emploi pertinentes.
        </p>
      </div>

      <CvUploadForm hasExistingProfile={hasExistingProfile} />

      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
        <div className="flex flex-wrap gap-2 text-sm">
          {["Importer", "Vérifier", "Enregistrer"].map((step, index) => (
            <span
              key={step}
              aria-current={index === activeStep ? "step" : undefined}
              className={`rounded-full px-3 py-1 ${index === activeStep ? "bg-brand-soft font-medium text-brand" : "bg-page text-muted"}`}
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

        {catalogSkills.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {catalogSkills.map((cs) => (
              <li
                key={cs.skillId}
                className="flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-sm font-medium text-brand"
              >
                <span>
                  {cs.skill.name}
                  {cs.level ? ` · ${LEVELS[cs.level]}` : ""}
                  {(cvFields.includes(`skill:${cs.skillId}`) ||
                    (!hasSpecificSkillTags && cvFields.includes("skills") && cvSkills.has(cs.skill.name))) && (
                    <span className="ml-1 rounded-full bg-white/70 px-2 py-0.5 text-xs">depuis le CV</span>
                  )}
                </span>
                <form action={removeSkillAction}>
                  <input type="hidden" name="skillId" value={cs.skillId} />
                  <button
                    type="submit"
                    aria-label={`Supprimer ${cs.skill.name}`}
                    className="min-h-11 min-w-11 rounded-full text-brand/60 transition hover:text-red-600 focus-visible:outline"
                  >
                    ×
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
        {catalogSkills.length === 0 && (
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

        {profile.experiences.length > 0 && (
          <ol className="flex flex-col gap-3 border-l-2 border-brand/20 pl-4">
            {profile.experiences.map((exp) => (
              <li key={exp.id} className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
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
                      aria-label={`Supprimer l’expérience ${exp.title}`}
                      className="min-h-11 shrink-0 rounded-lg px-3 text-sm text-muted transition hover:text-red-600 focus-visible:outline"
                    >
                      Supprimer
                    </button>
                  </form>
                </div>
                {exp.description && (
                  <p className="whitespace-pre-line text-sm">{exp.description}</p>
                )}
                <details className="border-t border-line pt-2">
                  <summary className="min-h-11 cursor-pointer py-2 text-sm font-medium text-brand focus-visible:outline">
                    Modifier
                  </summary>
                  <ExperienceEditForm
                    id={exp.id}
                    title={exp.title}
                    companyName={exp.companyName}
                    location={exp.location}
                    startDate={exp.startDate}
                    endDate={exp.endDate}
                    isCurrent={exp.isCurrent}
                    description={exp.description}
                    fromCv={
                      cvFields.includes(`experience:${exp.id}`) ||
                      (!cvFields.some((field) => field.startsWith("experience:")) &&
                        cvFields.includes("experiences") &&
                        cvExperienceKeys.has([
                          normalizeSourceValue(exp.title),
                          normalizeSourceValue(exp.companyName),
                          sourceDate(exp.startDate),
                        ].join("|")))
                    }
                  />
                </details>
              </li>
            ))}
          </ol>
        )}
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

        {profile.educations.length > 0 && (
          <ol className="flex flex-col gap-3 border-l-2 border-brand/20 pl-4">
            {profile.educations.map((edu) => (
              <li key={edu.id} className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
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
                      aria-label={`Supprimer la formation ${edu.degree}`}
                      className="min-h-11 shrink-0 rounded-lg px-3 text-sm text-muted transition hover:text-red-600 focus-visible:outline"
                    >
                      Supprimer
                    </button>
                  </form>
                </div>
                {edu.description && (
                  <p className="whitespace-pre-line text-sm">{edu.description}</p>
                )}
                <details className="border-t border-line pt-2">
                  <summary className="min-h-11 cursor-pointer py-2 text-sm font-medium text-brand focus-visible:outline">
                    Modifier
                  </summary>
                  <EducationEditForm
                    id={edu.id}
                    degree={edu.degree}
                    field={edu.field}
                    school={edu.school}
                    startDate={edu.startDate}
                    endDate={edu.endDate}
                    isCurrent={edu.isCurrent}
                    description={edu.description}
                    fromCv={
                      cvFields.includes(`education:${edu.id}`) ||
                      (!cvFields.some((field) => field.startsWith("education:")) &&
                        cvFields.includes("educations") &&
                        cvEducationKeys.has([
                          normalizeSourceValue(edu.degree),
                          normalizeSourceValue(edu.school),
                          sourceDate(edu.startDate ?? edu.endDate),
                        ].join("|")))
                    }
                  />
                </details>
              </li>
            ))}
          </ol>
        )}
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

    </main>
  );
}
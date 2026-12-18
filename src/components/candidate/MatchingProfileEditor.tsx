"use client";

import { useActionState, useState } from "react";
import {
  saveMatchingProfileAction,
  type ProfileSaveState,
} from "@/modules/matching/profile-actions";
import { EDUCATION_LABELS, EDUCATION_LEVELS } from "@/modules/employer/jobs/constants";
import { LANGUAGE_CODES, LANGUAGE_LEVELS } from "@/modules/matching/languages";

type Props = {
  headline: string;
  bio: string;
  professionName: string;
  placeId: string;
  educationLevel: string;
  visibility: string;
  languages: Record<string, string>;
  professions: { nameFr: string }[];
  places: { id: string; name: string; governorate: string }[];
  sourceFields: string[];
};

const initialState: ProfileSaveState = {};
const controlClass = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20";
function placeLabel(places: Props["places"], placeId: string) {
  const place = places.find((p) => p.id === placeId);
  return place ? `${place.name} (${place.governorate})` : "";
}
export default function MatchingProfileEditor(props: Props) {
  const [state, action, pending] = useActionState(saveMatchingProfileAction, initialState);
  const [editedFields, setEditedFields] = useState<Set<string>>(new Set());
  const markEdited = (field: string) => {
    setEditedFields((previous) => new Set(previous).add(field));
  };
  const sourceBadge = (field: string) =>
    props.sourceFields.includes(field) && !editedFields.has(field)
      ? <span className="ml-2 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand">depuis le CV</span>
      : null;

  return (
    <form
      id="matching-profile-form"
      action={action}
      className="flex flex-col gap-4"
    >
      <section id="profil" className="flex scroll-mt-24 flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold">Profil de matching</h2>
          <p className="mt-1 text-sm text-muted">
            Vérifiez vos informations : elles servent au calcul de vos correspondances.
          </p>
        </div>

        <label htmlFor="candidate-headline" className="flex flex-col gap-1 text-sm">
          <span>Intitulé du profil{sourceBadge("headline")}</span>
          <input
            id="candidate-headline"
            name="headline"
            maxLength={100}
            defaultValue={props.headline}
            onChange={() => markEdited("headline")}
            className={controlClass}
          />
        </label>

        <label htmlFor="candidate-bio" className="flex flex-col gap-1 text-sm">
          <span>Résumé{sourceBadge("bio")}</span>
          <textarea
            id="candidate-bio"
            name="bio"
            rows={3}
            maxLength={2000}
            defaultValue={props.bio}
            onChange={() => markEdited("bio")}
            className={controlClass}
          />
        </label>

        <label htmlFor="candidate-profession" className="flex flex-col gap-1 text-sm">
          <span>Métier{sourceBadge("profession")}</span>
          <input
            id="candidate-profession"
            name="professionName"
            list="matching-professions"
            maxLength={60}
            defaultValue={props.professionName}
            onChange={() => markEdited("profession")}
            className={controlClass}
          />
          <datalist id="matching-professions">
            {props.professions.map(({ nameFr }) => <option key={nameFr} value={nameFr} />)}
          </datalist>
        </label>

                <label htmlFor="candidate-place" className="flex flex-col gap-1 text-sm">
          <span>Ville{sourceBadge("place")}</span>
          <input
            id="candidate-place"
            name="placeName"
            list="matching-places"
            maxLength={80}
            autoComplete="off"
            placeholder="Tapez votre ville"
            defaultValue={placeLabel(props.places, props.placeId)}
            onChange={() => markEdited("place")}
            className={controlClass}
          />
          <datalist id="matching-places">
            {props.places.map((place) => (
              <option key={place.id} value={`${place.name} (${place.governorate})`} />
            ))}
          </datalist>
        </label>

        <label htmlFor="candidate-education-level" className="flex flex-col gap-1 text-sm">
          <span>Niveau d’études{sourceBadge("educationLevel")}</span>
          <select
            id="candidate-education-level"
            name="educationLevel"
            defaultValue={props.educationLevel}
            onChange={() => markEdited("educationLevel")}
            className={controlClass}
          >
            <option value="">Non renseigné</option>
            {EDUCATION_LEVELS.map((level) => (
              <option key={level} value={level}>{EDUCATION_LABELS[level]}</option>
            ))}
          </select>
        </label>

        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-medium">
            Langues
          </legend>
          {LANGUAGE_CODES.map((code) => (
            <label key={code} htmlFor={`lang-${code}`} className="flex flex-col gap-1 text-sm">
              <span>{code.toUpperCase()}{sourceBadge(`language:${code}`)}</span>
              <select
                id={`lang-${code}`}
                name={`lang_${code}`}
                defaultValue={props.languages[code] ?? ""}
                onChange={() => markEdited(`language:${code}`)}
                className={controlClass}
              >
                <option value="">—</option>
                {LANGUAGE_LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
              </select>
            </label>
          ))}
        </fieldset>

        <label htmlFor="candidate-visibility" className="flex flex-col gap-1 text-sm">
          Visibilité du profil
          <select
            id="candidate-visibility"
            name="visibility"
            defaultValue={props.visibility}
            className={controlClass}
          >
            <option value="HIDDEN">Masqué</option>
            <option value="APPLICANTS_ONLY">Visible seulement aux entreprises où je postule</option>
            <option value="SEARCHABLE">Visible dans la recherche des recruteurs</option>
          </select>
        </label>
      </section>

            <div className="sticky bottom-16 z-20 rounded-2xl border border-line bg-surface/95 p-3 shadow-lg backdrop-blur sm:p-4 lg:bottom-4">
        <div className="flex items-center justify-between gap-3">
          <p
            role={state.ok ? "status" : state.message ? "alert" : "status"}
            aria-live="polite"
            className={`text-sm ${state.ok ? "text-brand" : state.message ? "text-red-600" : "text-muted"}`}
          >
            {state.message ?? "Vérifiez les informations de votre profil."}
          </p>
          <button
            type="submit"
            disabled={pending}
            className="min-h-11 shrink-0 rounded-lg bg-brand px-5 py-2 text-sm font-medium text-white transition hover:bg-brand-hover focus-visible:outline disabled:opacity-50"
          >
            {pending ? "Enregistrement…" : "Enregistrer le profil"}
          </button>
        </div>
      </div>
    </form>
  );
}

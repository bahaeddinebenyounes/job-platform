"use client";

import { useActionState, useState } from "react";
import { updateExperienceAction, type CvState } from "./actions";

const initialState: CvState = {};
const inputClass = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20";

function monthValue(date: Date | null): string {
  if (!date) return "";
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

type Props = {
  id: string;
  title: string;
  companyName: string;
  location: string | null;
  startDate: Date | null;
  endDate: Date | null;
  isCurrent: boolean;
  description: string | null;
  fromCv: boolean;
};

export default function ExperienceEditForm(props: Props) {
  const [state, action, pending] = useActionState(updateExperienceAction, initialState);
  const [edited, setEdited] = useState<Set<string>>(new Set());
  const markEdited = (field: string) => setEdited((fields) => new Set(fields).add(field));
  const fieldHasValue: Record<string, boolean> = {
    title: Boolean(props.title),
    companyName: Boolean(props.companyName),
    location: Boolean(props.location),
    dates: Boolean(props.startDate || props.endDate || props.isCurrent),
    description: Boolean(props.description),
  };
  const badge = (field: string) => props.fromCv && fieldHasValue[field] && !edited.has(field)
    ? <span className="ml-2 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand">depuis le CV</span>
    : null;

  return (
    <form action={action} className="mt-3 flex flex-col gap-3">
      <input type="hidden" name="id" value={props.id} />
      <label htmlFor={`experience-title-${props.id}`} className="flex flex-col gap-1 text-sm">
        <span>Intitulé du poste{badge("title")}</span>
        <input
          id={`experience-title-${props.id}`}
          name="title"
          defaultValue={props.title}
          maxLength={100}
          onChange={() => markEdited("title")}
          className={inputClass}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label htmlFor={`experience-company-${props.id}`} className="flex flex-col gap-1 text-sm">
          <span>Entreprise{badge("companyName")}</span>
          <input
            id={`experience-company-${props.id}`}
            name="companyName"
            defaultValue={props.companyName}
            maxLength={100}
            onChange={() => markEdited("companyName")}
            className={inputClass}
          />
        </label>
        <label htmlFor={`experience-location-${props.id}`} className="flex flex-col gap-1 text-sm">
          <span>Lieu{badge("location")}</span>
          <input
            id={`experience-location-${props.id}`}
            name="location"
            defaultValue={props.location ?? ""}
            maxLength={100}
            onChange={() => markEdited("location")}
            className={inputClass}
          />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label htmlFor={`experience-start-${props.id}`} className="flex flex-col gap-1 text-sm">
          <span>Début{badge("dates")}</span>
          <input
            id={`experience-start-${props.id}`}
            name="startDate"
            type="month"
            defaultValue={monthValue(props.startDate)}
            onChange={() => markEdited("dates")}
            className={inputClass}
          />
        </label>
        <label htmlFor={`experience-end-${props.id}`} className="flex flex-col gap-1 text-sm">
          Fin
          <input
            id={`experience-end-${props.id}`}
            name="endDate"
            type="month"
            defaultValue={monthValue(props.endDate)}
            onChange={() => markEdited("dates")}
            className={inputClass}
          />
        </label>
      </div>
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input
          name="isCurrent"
          type="checkbox"
          defaultChecked={props.isCurrent}
          onChange={() => markEdited("dates")}
          className="h-4 w-4 accent-brand"
        />
        J’occupe actuellement ce poste
      </label>
      <label htmlFor={`experience-description-${props.id}`} className="flex flex-col gap-1 text-sm">
        <span>Missions{badge("description")}</span>
        <textarea
          id={`experience-description-${props.id}`}
          name="description"
          rows={3}
          defaultValue={props.description ?? ""}
          maxLength={2000}
          onChange={() => markEdited("description")}
          className={inputClass}
        />
      </label>
      {state.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
      {state.success && <p role="status" className="text-sm text-brand">Expérience mise à jour.</p>}
      <button
        type="submit"
        disabled={pending}
        className="min-h-11 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white focus-visible:outline disabled:opacity-50 sm:self-start"
      >
        {pending ? "Enregistrement…" : "Enregistrer les modifications"}
      </button>
    </form>
  );
}

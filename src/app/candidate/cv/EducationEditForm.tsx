"use client";

import { useActionState, useState } from "react";
import { updateEducationAction, type CvState } from "./actions";

const initialState: CvState = {};
const inputClass = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20";

function monthValue(date: Date | null): string {
  if (!date) return "";
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

type Props = {
  id: string;
  degree: string;
  field: string | null;
  school: string;
  startDate: Date | null;
  endDate: Date | null;
  isCurrent: boolean;
  description: string | null;
  fromCv: boolean;
};

export default function EducationEditForm(props: Props) {
  const [state, action, pending] = useActionState(updateEducationAction, initialState);
  const [edited, setEdited] = useState<Set<string>>(new Set());
  const markEdited = (field: string) => setEdited((fields) => new Set(fields).add(field));
  const fieldHasValue: Record<string, boolean> = {
    degree: Boolean(props.degree),
    field: Boolean(props.field),
    school: Boolean(props.school),
    dates: Boolean(props.startDate || props.endDate || props.isCurrent),
    description: Boolean(props.description),
  };
  const badge = (field: string) => props.fromCv && fieldHasValue[field] && !edited.has(field)
    ? <span className="ml-2 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand">depuis le CV</span>
    : null;

  return (
    <form action={action} className="mt-3 flex flex-col gap-3">
      <input type="hidden" name="id" value={props.id} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label htmlFor={`education-degree-${props.id}`} className="flex flex-col gap-1 text-sm">
          <span>Diplôme{badge("degree")}</span>
          <input
            id={`education-degree-${props.id}`}
            name="degree"
            defaultValue={props.degree}
            maxLength={100}
            onChange={() => markEdited("degree")}
            className={inputClass}
          />
        </label>
        <label htmlFor={`education-field-${props.id}`} className="flex flex-col gap-1 text-sm">
          <span>Domaine{badge("field")}</span>
          <input
            id={`education-field-${props.id}`}
            name="field"
            defaultValue={props.field ?? ""}
            maxLength={100}
            onChange={() => markEdited("field")}
            className={inputClass}
          />
        </label>
      </div>
      <label htmlFor={`education-school-${props.id}`} className="flex flex-col gap-1 text-sm">
        <span>Établissement{badge("school")}</span>
        <input
          id={`education-school-${props.id}`}
          name="school"
          defaultValue={props.school}
          maxLength={100}
          onChange={() => markEdited("school")}
          className={inputClass}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label htmlFor={`education-start-${props.id}`} className="flex flex-col gap-1 text-sm">
          <span>Début{badge("dates")}</span>
          <input
            id={`education-start-${props.id}`}
            name="startDate"
            type="month"
            defaultValue={monthValue(props.startDate)}
            onChange={() => markEdited("dates")}
            className={inputClass}
          />
        </label>
        <label htmlFor={`education-end-${props.id}`} className="flex flex-col gap-1 text-sm">
          Fin
          <input
            id={`education-end-${props.id}`}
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
        Je suis actuellement cette formation
      </label>
      <label htmlFor={`education-description-${props.id}`} className="flex flex-col gap-1 text-sm">
        <span>Détails{badge("description")}</span>
        <textarea
          id={`education-description-${props.id}`}
          name="description"
          rows={3}
          defaultValue={props.description ?? ""}
          maxLength={2000}
          onChange={() => markEdited("description")}
          className={inputClass}
        />
      </label>
      {state.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
      {state.success && <p role="status" className="text-sm text-brand">Formation mise à jour.</p>}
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

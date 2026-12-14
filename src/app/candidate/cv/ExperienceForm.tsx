"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addExperienceAction, type CvState } from "./actions";

const initialState: CvState = {};

export default function ExperienceForm() {
  const [state, formAction, pending] = useActionState(
    addExperienceAction,
    initialState
  );
  const [isCurrent, setIsCurrent] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      onReset={() => setIsCurrent(false)}
      className="flex flex-col gap-3"
    >
      <label htmlFor="candidate-experience-title" className="flex flex-col gap-1 text-sm">
        Intitulé du poste
        <input
          id="candidate-experience-title"
          name="title"
          type="text"
          placeholder="Ex. Développeuse web"
          required
          className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label htmlFor="candidate-experience-company" className="flex flex-col gap-1 text-sm">
          Entreprise
          <input
            id="candidate-experience-company"
            name="companyName"
            type="text"
            placeholder="Nom de l’entreprise"
            required
            className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>
        <label htmlFor="candidate-experience-location" className="flex flex-col gap-1 text-sm">
          Lieu (facultatif)
          <input
            id="candidate-experience-location"
            name="location"
            type="text"
            className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm text-muted">
          Début
          <input
            name="startDate"
            type="month"
            className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-muted">
          Fin
          <input
            name="endDate"
            type="month"
            disabled={isCurrent}
            className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:opacity-50"
          />
        </label>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          name="isCurrent"
          type="checkbox"
          aria-label="J’occupe actuellement ce poste"
          checked={isCurrent}
          onChange={(e) => setIsCurrent(e.target.checked)}
          className="accent-brand"
        />
        J’occupe actuellement ce poste
      </label>

      <label htmlFor="candidate-experience-description" className="flex flex-col gap-1 text-sm">
        Missions et réalisations (facultatif)
        <textarea
          id="candidate-experience-description"
          name="description"
          rows={3}
          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
      </label>

      {state.error && <p role="alert" aria-live="polite" className="text-sm text-red-600">{state.error}</p>}
      {state.success && <p role="status" aria-live="polite" className="text-sm text-brand">Expérience ajoutée.</p>}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-hover focus-visible:outline disabled:opacity-50 sm:self-start"
      >
        {pending ? "Ajout…" : "Ajouter l’expérience"}
      </button>
    </form>
  );
}
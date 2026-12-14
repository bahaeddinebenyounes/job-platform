"use client";

import { useActionState, useEffect, useRef } from "react";
import { addSkillAction, type CvState } from "./actions";

const initialState: CvState = {};

export default function SkillForm() {
  const [state, formAction, pending] = useActionState(
    addSkillAction,
    initialState
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="candidate-skill-name" className="sr-only">Ajouter une compétence</label>
        <input
          id="candidate-skill-name"
          name="name"
          type="text"
          placeholder="Compétence (ex. React)"
          required
          className="min-h-11 w-full flex-1 rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        <label htmlFor="candidate-skill-level" className="sr-only">Niveau de compétence</label>
        <select
          id="candidate-skill-level"
          name="level"
          defaultValue="2"
          className="min-h-11 rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
        >
          <option value="1">Débutant</option>
          <option value="2">Intermédiaire</option>
          <option value="3">Avancé</option>
          <option value="4">Expert</option>
        </select>
      </div>

      {state.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-hover focus-visible:outline disabled:opacity-50 sm:self-start"
      >
        {pending ? "Ajout…" : "Ajouter la compétence"}
      </button>
    </form>
  );
}
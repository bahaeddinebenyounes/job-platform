"use client";

import { useActionState } from "react";
import { applyToJobAction, type ApplyState } from "@/modules/matching/apply-actions";

export function ApplyButton({ jobId }: { jobId: string }) {
  const [state, action, pending] = useActionState<ApplyState, FormData>(applyToJobAction, {});

  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <input type="hidden" name="jobId" value={jobId} />
      <button
        type="submit"
        disabled={pending || state.ok}
        className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
      >
        {pending ? "Envoi…" : state.ok ? "Envoyée" : "Postuler"}
      </button>
      {state.message && !state.ok && (
        <p role="alert" className="text-xs text-red-600">{state.message}</p>
      )}
    </form>
  );
}
"use client";

import { useActionState } from "react";
import { updateProfileAction } from "@/modules/employer/company/profile-actions";
import { Field, inputClass } from "./Field";

export function ProfileEditForm({ tagline, description }: { tagline: string; description: string }) {
  const [state, action, pending] = useActionState(updateProfileAction, {});
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="mx-auto flex max-w-2xl flex-col gap-4">
      {state.message && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{state.message}</p>}
      <Field label="Slogan" error={e.tagline}>
        <input name="tagline" maxLength={120} defaultValue={tagline} className={inputClass} />
      </Field>
      <Field label="Description" error={e.description}>
        <textarea name="description" rows={5} maxLength={2000} defaultValue={description} className={inputClass} />
      </Field>
      <Field label="Logo (PNG/JPG/WEBP, 2 Mo)">
        <input name="logo" type="file" accept="image/png,image/jpeg,image/webp" className="text-sm" />
      </Field>
      <Field label="Bannière (PNG/JPG/WEBP, 2 Mo)">
        <input name="banner" type="file" accept="image/png,image/jpeg,image/webp" className="text-sm" />
      </Field>
      <button disabled={pending} className="self-start rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
        {pending ? "Enregistrement…" : "Enregistrer"}
      </button>
    </form>
  );
}
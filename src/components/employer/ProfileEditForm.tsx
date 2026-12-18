"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera, ImagePlus } from "lucide-react";
import { updateProfileAction } from "@/modules/employer/company/profile-actions";
import { btnPrimary, btnSecondary } from "@/components/ui/styles";
import { Field, inputClass } from "./Field";

const MAX_BYTES = 2 * 1024 * 1024;

function useImagePreview(initial: string | null) {
  const [src, setSrc] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [changed, setChanged] = useState(false);
  const blob = useRef<string | null>(null);

  useEffect(() => () => { if (blob.current) URL.revokeObjectURL(blob.current); }, []);

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setError("Image trop lourde (2 Mo maximum)");
      e.target.value = "";
      return;
    }
    setError(null);
    if (blob.current) URL.revokeObjectURL(blob.current);
    blob.current = URL.createObjectURL(file);
    setSrc(blob.current);
    setChanged(true);
  }
  return { src, error, changed, onChange };
}

type Props = {
  name: string;
  tagline: string;
  description: string;
  logoSrc: string | null;
  bannerSrc: string | null;
};

export function ProfileEditForm({ name, tagline, description, logoSrc, bannerSrc }: Props) {
  const [state, action, pending] = useActionState(updateProfileAction, {});
  const e = state.fieldErrors ?? {};
  const logo = useImagePreview(logoSrc);
  const banner = useImagePreview(bannerSrc);

  return (
    <form action={action} className="flex w-full flex-col gap-5">
      {state.message && <p className="rounded-md bg-danger-soft p-3 text-sm text-danger">{state.message}</p>}

      <div>
        <label className="group relative block h-40 cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed border-line-strong bg-brand-soft transition hover:border-brand focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/25">
          {banner.src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={banner.src} alt="Bannière" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full flex-col items-center justify-center gap-1 text-sm text-brand">
              <ImagePlus size={28} />
              Cliquez pour ajouter une bannière
            </span>
          )}
          <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-sm font-medium text-white opacity-0 transition group-hover:opacity-100">
            Changer la bannière
          </span>
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-surface/95 px-3 py-1.5 text-xs font-medium text-ink shadow transition group-hover:bg-brand group-hover:text-white">
            <Camera size={14} /> {banner.src ? "Modifier" : "Ajouter"}
          </span>
          <input name="banner" type="file" accept="image/png,image/jpeg,image/webp" onChange={banner.onChange} className="sr-only" />
        </label>
        {banner.error && <p className="mt-1 text-sm text-danger">{banner.error}</p>}
        {banner.changed && !banner.error && <p className="mt-1 text-xs text-muted">Nouvelle bannière sélectionnée — pensez à enregistrer.</p>}

        <div className="-mt-12 ml-6">
          <label className="group relative inline-block h-24 w-24 cursor-pointer overflow-hidden rounded-2xl border-4 border-surface bg-surface shadow transition hover:shadow-[var(--shadow-pop)] focus-within:ring-2 focus-within:ring-brand/40">
            {logo.src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo.src} alt="Logo" className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center bg-surface-2 text-3xl font-semibold text-muted">
                {name[0] ?? "?"}
              </span>
            )}
            <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-white opacity-0 transition group-hover:opacity-100">
              <Camera size={22} />
            </span>
            <span className="absolute bottom-1 right-1 rounded-full bg-brand p-1.5 text-white shadow transition group-hover:scale-110">
              <Camera size={12} />
            </span>
            <input name="logo" type="file" accept="image/png,image/jpeg,image/webp" onChange={logo.onChange} className="sr-only" />
          </label>
          <p className="mt-1 text-xs text-muted">Cliquez sur le logo pour le changer (PNG, JPG ou WEBP, 2 Mo max).</p>
          {logo.error && <p className="text-sm text-danger">{logo.error}</p>}
          {logo.changed && !logo.error && <p className="text-xs text-muted">Nouveau logo sélectionné — pensez à enregistrer.</p>}
        </div>
      </div>

      <Field label="Nom de l'entreprise" error={e.name}>
        <input name="name" required minLength={2} maxLength={100} defaultValue={name} className={inputClass} />
      </Field>
      <Field label="Slogan" error={e.tagline}>
        <input name="tagline" maxLength={120} defaultValue={tagline} className={inputClass} />
      </Field>
      <Field label="Description" error={e.description}>
        <textarea name="description" rows={5} maxLength={2000} defaultValue={description} className={inputClass} />
      </Field>

      <div className="flex gap-2">
        <button disabled={pending} className={btnPrimary}>
          {pending ? "Enregistrement…" : "Enregistrer"}
        </button>
        <Link href="/employer/company" className={btnSecondary}>Annuler</Link>
      </div>
    </form>
  );
}
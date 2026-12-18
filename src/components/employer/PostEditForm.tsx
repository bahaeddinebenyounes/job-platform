"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { updatePostAction } from "@/modules/employer/posts/actions";
import { btnPrimary, btnSecondary } from "@/components/ui/styles";
import { Field, inputClass } from "./Field";

const MAX_IMAGES = 4;

type Props = {
  post: {
    id: string;
    type: string;
    title: string;
    content: string;
    videoUrl: string | null;
    images: { key: string; url: string }[];
  };
};

export function PostEditForm({ post }: Props) {
  const [state, action, pending] = useActionState(updatePostAction, {});
  const [kept, setKept] = useState(post.images);
  const [fileError, setFileError] = useState<string | null>(null);
  const e = state.fieldErrors ?? {};
  const allowed = MAX_IMAGES - kept.length;

  return (
    <form action={action} className="flex w-full flex-col gap-4">
      {state.message && <p className="rounded-md bg-danger-soft p-3 text-sm text-danger">{state.message}</p>}

      <input type="hidden" name="postId" value={post.id} />
      {kept.map((img) => (
        <input key={img.key} type="hidden" name="keep" value={img.key} />
      ))}

      <Field label="Type" error={e.type}>
        <select name="type" defaultValue={post.type} className={inputClass}>
          <option value="PROJECT">Réalisation</option>
          <option value="NEWS">Actualité</option>
        </select>
      </Field>
      <Field label="Titre" error={e.title}>
        <input name="title" required maxLength={120} defaultValue={post.title} className={inputClass} />
      </Field>
      <Field label="Description" error={e.content}>
        <textarea name="content" required rows={6} defaultValue={post.content} className={inputClass} />
      </Field>

      <div className="space-y-2">
        <p className="text-sm font-medium">Images actuelles</p>
        {kept.length > 0 ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {kept.map((img) => (
              <div key={img.key} className="group relative overflow-hidden rounded-lg border border-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt="" className="aspect-square w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setKept((k) => k.filter((x) => x.key !== img.key))}
                  aria-label="Retirer cette image"
                  className="absolute right-1.5 top-1.5 rounded-full bg-black/70 p-1.5 text-white transition hover:bg-danger"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">Aucune image.</p>
        )}
      </div>

      <div className="space-y-1">
        <label className="text-sm font-medium" htmlFor="new-images">
          Ajouter des images ({allowed} possible{allowed > 1 ? "s" : ""} — PNG/JPG/WEBP, 3 Mo chacune)
        </label>
        <input
          id="new-images"
          name="images"
          type="file"
          multiple
          disabled={allowed <= 0}
          accept="image/png,image/jpeg,image/webp"
          onChange={(ev) => {
            const files = ev.target.files ? Array.from(ev.target.files) : [];
            if (files.length > allowed) {
              setFileError(`Vous pouvez encore ajouter ${allowed} image(s) au maximum.`);
              ev.target.value = "";
            } else if (files.some((f) => f.size > 3 * 1024 * 1024)) {
              setFileError("Une image dépasse 3 Mo.");
              ev.target.value = "";
            } else {
              setFileError(null);
            }
          }}
          className="block text-sm"
        />
        {fileError && <p className="text-sm text-danger">{fileError}</p>}
      </div>

      <Field label="Vidéo (lien YouTube ou Vimeo — laissez vide pour la retirer)" error={e.videoUrl}>
        <input
          name="videoUrl"
          defaultValue={post.videoUrl ?? ""}
          placeholder="https://www.youtube.com/watch?v=..."
          className={inputClass}
        />
      </Field>

      <div className="flex gap-2">
        <button disabled={pending} className={btnPrimary}>
          {pending ? "Enregistrement…" : "Enregistrer"}
        </button>
        <Link href="/employer/posts" className={btnSecondary}>Annuler</Link>
      </div>
    </form>
  );
}
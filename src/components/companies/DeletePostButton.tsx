"use client";

import { Trash2 } from "lucide-react";
import { deleteOwnPostAction } from "@/modules/companies/actions";

export function DeletePostButton({ postId }: { postId: string }) {
  return (
    <form
      action={deleteOwnPostAction}
      onSubmit={(e) => {
        if (!confirm("Supprimer cette publication ? Cette action est définitive.")) e.preventDefault();
      }}
    >
      <input type="hidden" name="postId" value={postId} />
      <button
        type="submit"
        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-danger transition hover:bg-danger-soft"
      >
        <Trash2 size={14} /> Supprimer
      </button>
    </form>
  );
}
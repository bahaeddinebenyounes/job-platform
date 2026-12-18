"use client";

import { useActionState } from "react";
import Link from "next/link";
import { resetPasswordAction, type ResetState } from "./actions";

const initialState: ResetState = {};

export default function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(resetPasswordAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <input
        name="password"
        type="password"
        placeholder="New password (8 characters minimum)"
        required
        minLength={8}
        autoComplete="new-password"
        className="rounded border p-2"
      />
      <input
        name="confirm"
        type="password"
        placeholder="Confirm new password"
        required
        minLength={8}
        autoComplete="new-password"
        className="rounded border p-2"
      />

      {state.error && (
        <p className="text-sm text-red-600">
          {state.error}{" "}
          {state.error.includes("expired") && (
            <Link href="/forgot-password" className="underline">
              Request a new link
            </Link>
          )}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded bg-black p-2 text-white disabled:opacity-50"
      >
        {pending ? "Saving..." : "Save new password"}
      </button>
    </form>
  );
}

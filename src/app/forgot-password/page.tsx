"use client";

import { useActionState } from "react";
import Link from "next/link";
import { forgotPasswordAction, type ForgotState } from "./actions";

const initialState: ForgotState = {};

export default function ForgotPasswordPage() {
  const [state, formAction, pending] = useActionState(forgotPasswordAction, initialState);

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-semibold">Forgot your password?</h1>

      {state.sent ? (
        <p className="text-sm text-green-600">
          If an account exists for this email, we have sent a link to reset your password.
          The link is valid for 1 hour.
        </p>
      ) : (
        <>
          <p className="text-sm text-gray-600">
            Enter your email and we will send you a link to choose a new password.
          </p>

          <form action={formAction} className="flex flex-col gap-4">
            <input
              name="email"
              type="email"
              placeholder="Email"
              required
              className="rounded border p-2"
            />

            {state.error && <p className="text-sm text-red-600">{state.error}</p>}

            <button
              type="submit"
              disabled={pending}
              className="rounded bg-black p-2 text-white disabled:opacity-50"
            >
              {pending ? "Sending..." : "Send reset link"}
            </button>
          </form>
        </>
      )}

      <Link href="/login" className="text-sm underline">
        Back to log in
      </Link>
    </main>
  );
}

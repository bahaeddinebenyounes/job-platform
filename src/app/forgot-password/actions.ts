"use server";

import { z } from "zod";
import { requestPasswordReset } from "@/modules/auth/password-reset";

export type ForgotState = { error?: string; sent?: boolean };

export async function forgotPasswordAction(
  _prev: ForgotState,
  formData: FormData
): Promise<ForgotState> {
  const parsed = z.string().email("Invalid email").safeParse(formData.get("email"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  try {
    await requestPasswordReset(parsed.data);
  } catch (error) {
    // Same answer whatever happens, so the form never reveals which emails have an account.
    console.error("[forgot-password]", error);
  }
  return { sent: true };
}

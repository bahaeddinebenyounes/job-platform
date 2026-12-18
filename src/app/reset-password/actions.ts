"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { resetPassword } from "@/modules/auth/password-reset";

const schema = z
  .object({
    token: z.string().min(10, "This link is invalid"),
    password: z.string().min(8, "Password must have at least 8 characters"),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    message: "Passwords do not match",
    path: ["confirm"],
  });

export type ResetState = { error?: string };

export async function resetPasswordAction(
  _prev: ResetState,
  formData: FormData
): Promise<ResetState> {
  const parsed = schema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const ok = await resetPassword(parsed.data.token, parsed.data.password);
  if (!ok) {
    return { error: "This link is invalid or has expired. Request a new one." };
  }

  redirect("/login?reset=1");
}

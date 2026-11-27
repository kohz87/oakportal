"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { clientIp } from "@/lib/http/client-ip";
import { ValidationError } from "@/lib/errors";
import { resetPassword } from "@/server/auth/reset-password";

export type ResetPasswordState = { error?: string };

// Sets the new password from the emailed link, then sends the person to sign in.
export async function resetPasswordAction(_previous: ResetPasswordState, formData: FormData): Promise<ResetPasswordState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password !== confirm) return { error: "The two passwords do not match." };
  try {
    await resetPassword({ token, password }, { ip: clientIp(await headers()) });
  } catch (err) {
    if (err instanceof ValidationError) return { error: err.fieldErrors.password?.[0] ?? err.message };
    throw err;
  }
  redirect("/login?reset=done");
}

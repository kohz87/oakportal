"use server";

import { requestPasswordReset } from "@/server/auth/request-password-reset";

export type RequestResetState = { sent?: boolean };

// Always reports "sent", so the page never shows whether the address belongs to an account.
export async function requestResetAction(_previous: RequestResetState, formData: FormData): Promise<RequestResetState> {
  const email = String(formData.get("email") ?? "");
  try {
    await requestPasswordReset({ email });
  } catch {
    console.error("Password reset request could not be processed.");
  }
  return { sent: true };
}

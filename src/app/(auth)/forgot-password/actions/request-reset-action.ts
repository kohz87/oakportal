"use server";

import { after } from "next/server";
import { logger } from "@/lib/log/logger";
import { requestPasswordReset } from "@/server/auth/request-password-reset";

export type RequestResetState = { sent?: boolean };

// Returns at once and does the work after the response, so timing never shows whether the address has an account.
export async function requestResetAction(_previous: RequestResetState, formData: FormData): Promise<RequestResetState> {
  const email = String(formData.get("email") ?? "");
  after(async () => {
    try {
      await requestPasswordReset({ email });
    } catch {
      logger.error("Password reset request could not be processed.");
    }
  });
  return { sent: true };
}

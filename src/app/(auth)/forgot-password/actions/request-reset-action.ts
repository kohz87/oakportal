"use server";

import { after } from "next/server";
import { isPlausibleEmail } from "@/lib/auth/is-plausible-email";
import { logger } from "@/lib/log/logger";
import { requestPasswordReset } from "@/server/auth/request-password-reset";

// error is the line for the whole form; fieldErrors holds the message for the email box when that is what is wrong.
export type RequestResetState = { sent?: boolean; error?: string; fieldErrors?: Record<string, string[]> };

// A badly spelled address is told so at once. A well-formed one returns at once and does the work after the response, so timing
// never shows whether the address has an account.
export async function requestResetAction(_previous: RequestResetState, formData: FormData): Promise<RequestResetState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!isPlausibleEmail(email)) return { fieldErrors: { email: ["Enter a full email address, such as name@yourfirm.com."] } };
  after(async () => {
    try {
      await requestPasswordReset({ email });
    } catch {
      logger.error("Password reset request could not be processed.");
    }
  });
  return { sent: true };
}

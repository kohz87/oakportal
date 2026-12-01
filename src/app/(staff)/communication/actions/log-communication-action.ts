"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError, ValidationError } from "@/lib/errors";
import { logCommunication } from "@/server/communication/log-communication";
import { formToLogInput } from "./form-to-log-input";

export type LogCommunicationState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
};

// Logs a call, meeting, note or email against a company for the signed-in person.
export async function logCommunicationAction(
  _previous: LogCommunicationState,
  formData: FormData,
): Promise<LogCommunicationState> {
  try {
    const ctx = await requireCtx();
    await logCommunication(ctx, formToLogInput(formData));
  } catch (err) {
    if (err instanceof AppError) {
      return {
        ok: false,
        error: err.message,
        fieldErrors: err instanceof ValidationError ? err.fieldErrors : undefined,
      };
    }
    throw err;
  }
  revalidatePath("/communication");
  revalidatePath("/companies/[id]", "page");
  revalidatePath("/contacts/[id]", "page");
  return { ok: true };
}

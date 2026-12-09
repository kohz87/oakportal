"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { remindSigners } from "@/server/esigning/remind-signers";
import { revalidateEnvelope } from "../_lib/revalidate-envelope";
import { toEsigningActionState, type EsigningActionState } from "../_lib/esigning-action-state";

// Emails every waiting signer their existing link again (once per envelope per hour). Signers whose email failed are named.
export async function remindSignersAction(_previous: EsigningActionState, formData: FormData): Promise<EsigningActionState> {
  const envelopeId = String(formData.get("envelopeId") ?? "");
  try {
    const ctx = await requireCtx();
    const result = await remindSigners(ctx, { envelopeId });
    revalidateEnvelope(envelopeId);
    const maybeText = result.maybeSent.length > 0 ? " The email to " + result.maybeSent.join(", ") + " may have been sent: check the Sent Items of the shared mailbox." : "";
    if (result.emailFailed.length > 0) {
      const sent = result.reminded === 0 ? "No reminder could be sent." : result.reminded + " reminder(s) sent.";
      return { ok: false, error: sent + " The email to " + result.emailFailed.join(", ") + " failed; their link is unchanged." + maybeText, fieldErrors: {} };
    }
    return { ok: true, message: (result.reminded === 1 ? "Reminder sent." : "Reminders sent.") + maybeText };
  } catch (err) {
    return toEsigningActionState(err);
  }
}

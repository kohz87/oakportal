"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import { remindSigners } from "@/server/esigning/remind-signers";
import { revalidateEnvelope } from "../_lib/revalidate-envelope";
import { toEsigningActionState, type EsigningActionState } from "../_lib/esigning-action-state";

// Emails every waiting signer their existing link again (each at most once an hour). Signers skipped or whose email failed are named.
export async function remindSignersAction(_previous: EsigningActionState, formData: FormData): Promise<EsigningActionState> {
  const envelopeId = String(formData.get("envelopeId") ?? "");
  try {
    const ctx = await requireCtx();
    const result = await remindSigners(ctx, { envelopeId });
    revalidateEnvelope(envelopeId);
    const maybeText = result.maybeSent.length > 0 ? " The email to " + result.maybeSent.join(", ") + " may have been sent: check the Sent Items of the shared mailbox." : "";
    const skippedText = result.skipped.map((entry) => " " + entry.name + " was skipped: emailed in the last hour, can be reminded after " + formatDateTimeSgt(entry.nextAt) + ".").join("");
    if (result.notEmailed) {
      return { ok: true, message: "Nothing was emailed to " + result.notEmailed.join(", ") + ": email is not set up here. Copy their links from the Signers list." + skippedText };
    }
    if (result.emailFailed.length > 0) {
      const sent = result.reminded === 0 ? "No reminder could be sent." : result.reminded + " reminder(s) sent.";
      return { ok: false, error: sent + " The email to " + result.emailFailed.join(", ") + " failed; their link is unchanged." + maybeText + skippedText, fieldErrors: {} };
    }
    const invited = result.invited ?? [];
    const reminders = result.reminded - invited.length;
    const invitedText = invited.length > 0 ? "Invitation sent to " + invited.join(", ") + ", who had not received one." : "";
    const remindedText = reminders === 0 ? "" : reminders === 1 ? "Reminder sent." : "Reminders sent.";
    return { ok: true, message: [remindedText, invitedText].filter(Boolean).join(" ") + maybeText + skippedText };
  } catch (err) {
    return toEsigningActionState(err);
  }
}

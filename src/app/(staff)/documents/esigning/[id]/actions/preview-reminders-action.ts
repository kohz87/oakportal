"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import { previewReminders } from "@/server/esigning/preview-reminders";
import { toEsigningActionState } from "../_lib/esigning-action-state";

// The lines for the reminder dialog: who would be emailed, and who would be skipped with the reason and the next time. Sends nothing.
export async function previewRemindersAction(
  envelopeId: string,
): Promise<{ ok: true; send: string[]; skipped: string[] } | { ok: false; error: string }> {
  try {
    const ctx = await requireCtx();
    const plan = await previewReminders(ctx, { envelopeId });
    return {
      ok: true,
      send: plan.send.map((signer) => signer.name + " · " + signer.email + (signer.invitation ? " · gets the invitation: no earlier email has reached them" : "")),
      skipped: plan.skipped.map(
        (entry) => entry.name + ": " + entry.reason + (entry.nextAt ? ", can be reminded after " + formatDateTimeSgt(entry.nextAt) : ""),
      ),
    };
  } catch (err) {
    return { ok: false, error: toEsigningActionState(err).error };
  }
}

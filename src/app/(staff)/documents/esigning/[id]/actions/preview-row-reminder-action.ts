"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import { previewRowReminder } from "@/server/esigning/preview-row-reminder";
import { toEsigningActionState } from "../_lib/esigning-action-state";

export type RowReminderPreview =
  | { ok: true; send: string[]; others: { id: string; text: string; canCopy: boolean; name: string }[]; notice: string | null }
  | { ok: false; error: string };

// The lines for the list's Remind dialog: who would be emailed, and who would not with the reason. Sends nothing.
export async function previewRowReminderAction(envelopeId: string): Promise<RowReminderPreview> {
  try {
    const ctx = await requireCtx();
    const plan = await previewRowReminder(ctx, { envelopeId });
    return {
      ok: true,
      send: plan.send.map((signer) => signer.name + " · " + signer.email + (signer.invitation ? " · gets the invitation: no earlier email has reached them" : "")),
      others: plan.others.map((entry) => ({
        id: entry.id,
        name: entry.name,
        text: entry.name + (entry.reason ? ": " + entry.reason : "") + (entry.nextAt ? ", can be reminded after " + formatDateTimeSgt(entry.nextAt) : ""),
        canCopy: entry.canCopy,
      })),
      notice: plan.notice,
    };
  } catch (err) {
    return { ok: false, error: toEsigningActionState(err).error };
  }
}

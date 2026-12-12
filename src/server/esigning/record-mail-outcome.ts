import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import type { ReminderSlot } from "./claim-reminder-slot";
import type { MailKind } from "./event-mail-outcome";
import { releaseReminderSlot } from "./release-reminder-slot";
import { writeEnvelopeEvent } from "./write-envelope-event";

export interface MailOutcome {
  envelopeId: string;
  recipientId?: string | null;
  mail: MailKind;
  result: "sent" | "failed" | "maybe";
  /** The reminder slot to give back, for a mail that did not go out. */
  slot?: ReminderSlot;
}

// Puts the result of a signing email in the envelope's audit trail, so staff can see whether it went. "maybe" means the
// mail may have gone out although it reported a failure, so it is recorded as sent with maybeSent. Never throws: the
// email has already been tried, and a failure to write this row must not undo the action that sent it.
export async function recordMailOutcome(ctx: Ctx, outcome: MailOutcome): Promise<void> {
  try {
    await getScopedDb(ctx).$transaction(async (tx) => {
      if (outcome.slot) await releaseReminderSlot(tx, ctx.workspaceId, outcome.slot);
      await writeEnvelopeEvent(tx, ctx, {
        envelopeId: outcome.envelopeId,
        recipientId: outcome.recipientId ?? null,
        action: outcome.result === "failed" ? "EMAIL_FAILED" : "EMAIL_SENT",
        metadata: outcome.result === "maybe" ? { mail: outcome.mail, maybeSent: true } : { mail: outcome.mail },
      });
    });
  } catch (err) {
    logUnexpectedError("Could not record the outcome of a signing email", err);
  }
}

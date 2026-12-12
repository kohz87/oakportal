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
  /** The address of a copy that is no recipient, so the trail can name it. */
  to?: string;
  mail: MailKind;
  result: "sent" | "failed" | "maybe";
  /** True when email is not set up here, so the mail only reached the local outbox. */
  mailOff?: boolean;
  /** Set when a reminder or resend in fact sent the invitation or "your turn". */
  sentAs?: "invitation" | "your-turn";
  /** A completion mail that could carry no download links, because no public address is set up. */
  noLinks?: boolean;
  /** A decline notice with no active sender to tell. */
  noSender?: boolean;
  /** A completion run that could not look its sender up, so sent them nothing of their own. */
  senderUnknown?: boolean;
  /** The reminder slot to give back, for a mail that did not go out. */
  slot?: ReminderSlot;
}

// Puts the result of a signing, decline or completion email in the envelope's audit trail, so staff can see whether it went. "maybe" means the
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
        metadata: {
          mail: outcome.mail,
          ...(outcome.to ? { to: outcome.to } : {}),
          ...(outcome.result === "maybe" ? { maybeSent: true } : {}),
          ...(outcome.mailOff ? { mailOff: true } : {}),
          ...(outcome.sentAs ? { sentAs: outcome.sentAs } : {}),
          ...(outcome.noLinks ? { noLinks: true } : {}),
          ...(outcome.noSender ? { noSender: true } : {}),
          ...(outcome.senderUnknown ? { senderUnknown: true } : {}),
        },
      });
    });
  } catch (err) {
    logUnexpectedError("Could not record the outcome of a signing email", err);
  }
}

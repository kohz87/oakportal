import type { Ctx } from "@/lib/ctx/types";
import type { ReminderSlot } from "./claim-reminder-slot";
import type { MailKind } from "./event-mail-outcome";
import { recordMailOutcome } from "./record-mail-outcome";

export interface MailProblem {
  envelopeId: string;
  recipientId: string;
  mail: MailKind;
  // True: the mail may have gone out, so it is recorded as sent with the doubt. False: it did not go out.
  maybeSent?: boolean;
  // True: email is not set up here, so the mail only reached the local outbox. It did not go out.
  mailOff?: boolean;
  // Set when the mail was in fact the invitation or "your turn", sent by a reminder or resend.
  sentAs?: "invitation" | "your-turn";
  // The reminder slot to give back, for a mail that did not go out.
  slot?: ReminderSlot;
}

// Records on the envelope trail a mail that failed or may have been sent. A failure to record is logged and never thrown,
// so it cannot hide what happened to the send or stop the other signers being mailed.
export async function recordMailProblem(ctx: Ctx, problem: MailProblem): Promise<void> {
  const { maybeSent, ...rest } = problem;
  await recordMailOutcome(ctx, { ...rest, result: maybeSent ? "maybe" : "failed" });
}

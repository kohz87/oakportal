import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import type { MailTransportName } from "@/lib/mail/transport-types";
import { writeEnvelopeEvent } from "@/server/esigning/write-envelope-event";

export interface CompletionMailOutcome {
  envelopeId: string;
  /** The signer or CC recipient; null for an extra copy address, which is recorded by its address instead. */
  recipientId: string | null;
  email: string;
  /** How the mail left, or null when it did not go out. */
  mode: MailTransportName | null;
  /** True when the mail may have gone out although it reported a failure. */
  maybeSent?: boolean;
}

// Puts the outcome of one completion mail on the envelope trail, so staff can see who was mailed and who was not. A
// failure to record is logged and never thrown: it must not stop the other copies being sent.
export async function recordCompletionMail(ctx: Ctx, input: CompletionMailOutcome): Promise<void> {
  const { envelopeId, recipientId, email, mode, maybeSent = false } = input;
  const action = mode !== null || maybeSent ? "EMAIL_SENT" : "EMAIL_FAILED";
  const metadata = {
    mail: "completion",
    ...(recipientId ? {} : { to: email }),
    ...(mode === "outbox" ? { outbox: true } : {}),
    ...(maybeSent ? { maybeSent: true } : {}),
  };
  try {
    await getScopedDb(ctx).$transaction(async (tx) => {
      await writeEnvelopeEvent(tx, ctx, { envelopeId, recipientId, action, metadata });
    });
  } catch (err) {
    logUnexpectedError("Could not record the outcome of a completion email", err);
  }
}

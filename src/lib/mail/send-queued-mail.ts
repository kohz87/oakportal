import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { errorMessage } from "@/lib/log/error-message";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { deliverMail } from "./deliver-mail";
import { resolveMailTransport } from "./resolve-mail-transport";
import type { MailTransport } from "./transport-types";
import type { MailMessage } from "./types";

// Step two: delivers a mail queued by queueMail and marks its outbox row SENT. A failure marks it FAILED (the row and the
// audit written with it stay) and is rethrown. The row stores the transport used and, on a failure, a plain note (never a token).
// Nothing here sends a second time: a failed or lost Graph send is FAILED with a note that it may have been sent.
export async function sendQueuedMail(ctx: Ctx, id: string, msg: MailMessage, chosen?: MailTransport): Promise<void> {
  const scoped = getScopedDb(ctx);
  let transport = chosen;
  try {
    transport ??= await resolveMailTransport(ctx);
    await deliverMail(ctx, transport, id, msg);
  } catch (err) {
    // A failing bookkeeping write must not replace the real error: the caller decides from its code whether the mail may have gone out.
    await scoped.outboxEmail
      .update({ where: { id }, data: { status: "FAILED", error: errorMessage(err), ...(transport ? { transport: transport.kind } : {}) } })
      .catch((updateErr: unknown) => void logUnexpectedError("Could not mark the outbox row FAILED", updateErr));
    throw err;
  }
  // The mail is handed over. A database error now must not look like a failed send (the caller would send it again), so it is only logged.
  await scoped.outboxEmail
    .update({ where: { id }, data: { status: "SENT", sentAt: new Date(), transport: transport.kind } })
    .catch((updateErr: unknown) => void logUnexpectedError("Could not mark the outbox row SENT", updateErr));
}

import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { mailMessageSchema } from "./mail-schema";
import { recordOutbox } from "./record-outbox";
import { resolveMailTransport } from "./resolve-mail-transport";
import { sendMailSmtp } from "./send-mail-smtp";
import { sendQueuedMail } from "./send-queued-mail";
import type { MailTransportName } from "./transport-types";
import { writeOutbox } from "./write-outbox";
import type { MailMessage } from "./types";

// The one entry point for sending email. resolveMailTransport picks the path (the same choice sendQueuedMail makes): the local outbox,
// SMTP, or Microsoft Graph from the shared mailbox. A Graph mail needs its outbox id before it is sent (it travels in a header), so its
// row is written QUEUED first and then settled by sendQueuedMail.
export async function sendMail(ctx: Ctx, msg: MailMessage): Promise<{ id: string; mode: MailTransportName }> {
  const valid = parseOrThrow(mailMessageSchema, msg);
  const transport = await resolveMailTransport(ctx);
  if (transport.kind === "graph") {
    const id = await recordOutbox(ctx, valid, "QUEUED", undefined, undefined, "graph");
    await sendQueuedMail(ctx, id, valid, transport);
    return { id, mode: "graph" };
  }
  const id = transport.kind === "outbox" ? await writeOutbox(ctx, valid) : await sendMailSmtp(ctx, valid);
  return { id, mode: transport.kind };
}

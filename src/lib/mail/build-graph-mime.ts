import { createTransport } from "nodemailer";
import { OUTBOX_ID_HEADER } from "./build-graph-message";
import type { MailMessage } from "./types";

// Graph's JSON message holds one body, so a mail with both text and HTML is posted as MIME instead: base64 of a
// multipart/alternative message from the shared mailbox, with the outbox id header. It is only composed here, never sent.
// https://learn.microsoft.com/en-us/graph/outlook-send-mime-message
export async function buildGraphMime(mailbox: string, outboxId: string, msg: MailMessage): Promise<Uint8Array> {
  const composer = createTransport({ streamTransport: true, buffer: true, newline: "windows" });
  const info = await composer.sendMail({
    from: mailbox,
    to: msg.to,
    cc: msg.cc,
    subject: msg.subject,
    text: msg.text,
    html: msg.html,
    headers: { [OUTBOX_ID_HEADER]: outboxId },
  });
  return new TextEncoder().encode((info.message as Buffer).toString("base64"));
}

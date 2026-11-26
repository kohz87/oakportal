import type { Ctx } from "@/lib/ctx/types";
import { sendMail } from "@/lib/mail/send-mail";
import { buildSigningMail } from "./build-signing-mail";

// Emails one signer their link through the mail module. Called after the database change has committed.
export async function sendSigningEmail(
  ctx: Ctx,
  envelope: { title: string; emailSubject: string | null; message: string | null; expiresAt: Date | null },
  recipient: { name: string; email: string },
  link: string,
): Promise<void> {
  const mail = buildSigningMail({
    title: envelope.title,
    recipientName: recipient.name,
    subject: envelope.emailSubject,
    message: envelope.message,
    link,
    expiresAt: envelope.expiresAt,
  });
  await sendMail(ctx, { to: [recipient.email], subject: mail.subject, text: mail.text });
}

import type { Ctx } from "@/lib/ctx/types";
import { sendMail } from "@/lib/mail/send-mail";
import { buildSigningLinkMail } from "./build-signing-link-mail";
import type { SigningMailKind } from "./load-signing-mail-kinds";
import { loadMailSender } from "./mail/load-mail-sender";

// Emails one signer their link: the invitation, the same for a later step ("your turn"), or the reminder. The first two carry
// staff's own subject and message. Called after the database change has committed. Returns what the mail module did: mode "outbox" means the mail was written locally and nothing left this computer.
export async function sendSigningEmail(
  ctx: Ctx,
  kind: SigningMailKind,
  envelope: { id: string; createdById: string; title: string; emailSubject: string | null; message: string | null; expiresAt: Date | null },
  recipient: { name: string; email: string },
  link: string,
): Promise<Awaited<ReturnType<typeof sendMail>>> {
  const sender = await loadMailSender(ctx, envelope);
  const mail = buildSigningLinkMail(kind, envelope, { recipientName: recipient.name, link, sender });
  return sendMail(ctx, { to: [recipient.email], ...mail });
}

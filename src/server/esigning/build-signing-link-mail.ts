import { buildInvitationMail } from "./mail/build-invitation-mail";
import { buildReminderMail } from "./mail/build-reminder-mail";
import { buildYourTurnMail } from "./mail/build-your-turn-mail";
import type { EsignMail, MailSender } from "./mail/mail-types";
import type { SigningMailKind } from "./load-signing-mail-kinds";

// The mail that carries a signer's link. The invitation and "your turn" carry staff's own subject and message.
export function buildSigningLinkMail(
  kind: SigningMailKind,
  envelope: { title: string; emailSubject: string | null; message: string | null; expiresAt: Date | null },
  to: { recipientName: string; link: string; sender: MailSender },
): EsignMail {
  const input = { title: envelope.title, expiresAt: envelope.expiresAt, ...to };
  if (kind === "reminder") return buildReminderMail(input);
  const own = { ...input, subject: envelope.emailSubject, message: envelope.message };
  return kind === "your-turn" ? buildYourTurnMail(own) : buildInvitationMail(own);
}

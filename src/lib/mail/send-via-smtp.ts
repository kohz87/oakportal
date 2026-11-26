import { createTransport } from "nodemailer";
import type { SmtpSettings } from "./smtp-config-schema";
import type { MailMessage } from "./types";

// Sends one message through the SMTP server in the connector settings.
export async function sendViaSmtp(settings: SmtpSettings, msg: MailMessage): Promise<void> {
  const transport = createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    auth: settings.user ? { user: settings.user, pass: settings.pass } : undefined,
  });
  try {
    await transport.sendMail({
      from: settings.fromName ? { name: settings.fromName, address: settings.fromAddress } : settings.fromAddress,
      to: msg.to,
      cc: msg.cc,
      subject: msg.subject,
      text: msg.text,
      html: msg.html,
    });
  } finally {
    transport.close();
  }
}

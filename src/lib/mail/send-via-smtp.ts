import { createTransport } from "nodemailer";
import type { SmtpSettings } from "./smtp-config-schema";
import type { LoadedMailAttachment, MailMessage } from "./types";

const SMTP_CONNECTION_TIMEOUT_MS = 15_000;
const SMTP_GREETING_TIMEOUT_MS = 15_000;
// Longest silence allowed on an open connection (a large attachment can take a while to be accepted).
const SMTP_SOCKET_TIMEOUT_MS = 60_000;

// Sends one message through the SMTP server in the connector settings.
export async function sendViaSmtp(settings: SmtpSettings, msg: MailMessage, files: LoadedMailAttachment[] = []): Promise<void> {
  const transport = createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    // A relay that accepts the connection and then goes silent must not hold the caller (often a database transaction) for ever.
    connectionTimeout: SMTP_CONNECTION_TIMEOUT_MS,
    greetingTimeout: SMTP_GREETING_TIMEOUT_MS,
    socketTimeout: SMTP_SOCKET_TIMEOUT_MS,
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
      ...(files.length > 0
        ? { attachments: files.map((file) => ({ filename: file.name, content: Buffer.from(file.bytes), contentType: file.contentType })) }
        : {}),
    });
  } finally {
    transport.close();
  }
}

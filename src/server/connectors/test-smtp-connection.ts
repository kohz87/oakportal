import { createTransport } from "nodemailer";
import type { z } from "zod";
import { resolveAllowedHost } from "./assert-allowed-host";
import type { ConnectorTestOutcome } from "./connector-test-outcome";
import type { smtpValuesSchema } from "./provider-schemas";

type SmtpValues = z.output<typeof smtpValuesSchema>;

// Checks the SMTP server with verify(). When a recipient is given, also sends one short test message to it.
export async function testSmtpConnection(settings: SmtpValues, recipient?: string): Promise<ConnectorTestOutcome> {
  const CONNECT_FAILED = { ok: false, message: "Could not connect or sign in. Check the host, port, encryption and login." };
  let address: string;
  try {
    address = await resolveAllowedHost(settings.host, { kind: "smtp", port: settings.port });
  } catch {
    return CONNECT_FAILED;
  }
  // Connect to the address that was checked, and verify the certificate against the host name that was typed.
  const transport = createTransport({
    host: address,
    tls: { servername: settings.host },
    port: settings.port,
    secure: settings.secure,
    auth: settings.user ? { user: settings.user, pass: settings.pass } : undefined,
  });
  try {
    try {
      await transport.verify();
    } catch {
      return CONNECT_FAILED;
    }
    if (!recipient) return { ok: true, message: "Connected to the SMTP server." };
    try {
      await transport.sendMail({
        from: settings.fromName ? { name: settings.fromName, address: settings.fromAddress } : settings.fromAddress,
        to: recipient,
        subject: "Oakportal connection test",
        text: "This is a test message from Setup › Connectors in Oakportal.",
      });
      return { ok: true, message: "Connected, and a test message was sent to " + recipient + "." };
    } catch {
      return { ok: false, message: "Connected, but the test message could not be sent." };
    }
  } finally {
    transport.close();
  }
}

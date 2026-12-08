import { AppError } from "@/lib/errors";
import type { RetryTiming } from "@/lib/graph/fetch-with-retry";
import { sendViaGraph } from "@/lib/mail/send-via-graph";
import type { Microsoft365Values } from "./microsoft-365-values-schema";
import type { Microsoft365TestPart } from "./microsoft-365-test-part";

// The header value of a test mail: it has no outbox row.
export const TEST_MAIL_OUTBOX_ID = "connector-test";

const NOT_USED_TEXT =
  "no test email was sent, because Oakportal would not send real email through this connector. Make sure it is enabled and saved with Send email on, and that it is the default Microsoft 365 connector if you have more than one. The server may also be set up to keep email on the server instead of sending it.";

// Sends one short test email from the shared mailbox to the signed-in person, through the same sendViaGraph real mail uses. One try only
// (a person waits, and a send must never be repeated). A failure shows the stored plain wording, which never holds a token.
export async function testMicrosoft365Send(values: Microsoft365Values, recipient: string, realMailUsesThis: boolean, timing: RetryTiming): Promise<Microsoft365TestPart> {
  const { tenantId, clientId, clientSecret, mailbox } = values;
  if (!realMailUsesThis) return { name: "Send email", ok: false, text: NOT_USED_TEXT };
  try {
    await sendViaGraph({ credentials: { tenantId, clientId, clientSecret }, mailbox }, TEST_MAIL_OUTBOX_ID, {
      to: [recipient],
      subject: "Oakportal connection test",
      text: "This is a test message from Setup › Connectors in Oakportal, sent from " + mailbox + ".",
    }, timing);
    return { name: "Send email", ok: true, text: "ok, a test message was sent to " + recipient };
  } catch (err) {
    return { name: "Send email", ok: false, text: err instanceof AppError ? err.message : "failed: could not reach Microsoft Graph." };
  }
}

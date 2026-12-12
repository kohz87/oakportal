import { AppError } from "@/lib/errors";
import { getGraphToken } from "@/lib/graph/get-graph-token";
import { graphRequest } from "@/lib/graph/graph-request";
import type { RetryTiming } from "@/lib/graph/fetch-with-retry";
import { buildGraphMessage } from "./build-graph-message";
import { buildGraphMime } from "./build-graph-mime";
import { graphMailFailureText } from "./graph-mail-failure-text";
import { graphMailMaybeSent } from "./graph-mail-maybe-sent";
import { MAIL_MAYBE_SENT_CODE } from "./is-mail-maybe-sent";
import type { GraphSendTarget } from "./transport-types";
import type { LoadedMailAttachment, MailMessage } from "./types";

// A request with files is up to 4 MB, so it is given longer than a plain mail before it counts as "may have been sent".
const ATTACHMENT_SEND_TIMEOUT_MS = 120_000;

// Sends one mail from the shared mailbox. A 202 means Microsoft took it (no message id comes back; the outbox id travels in a header).
// A 202 send is not idempotent, so there is exactly one POST: the Graph client tries a POST again only on 429 and 503 (where Graph did
// nothing), never on a timeout, a dropped connection or a 504. A failure becomes an AppError whose message is safe to store; its code is MAIL_GRAPH_MAYBE_SENT when the mail may have gone out (callers treat that as delivered).
// https://learn.microsoft.com/en-us/graph/api/user-sendmail
export async function sendViaGraph(
  setup: GraphSendTarget,
  outboxId: string,
  msg: MailMessage,
  timing: RetryTiming = {},
  files: LoadedMailAttachment[] = [],
): Promise<void> {
  let token: string;
  try {
    token = await getGraphToken(setup.credentials, timing.now?.(), timing.timeoutMs);
  } catch {
    throw new AppError("Could not sign in to Microsoft 365. The email was not sent. Check the Microsoft 365 connector in Setup.", "MAIL_GRAPH_SIGN_IN", 502);
  }
  try {
    await graphRequest(token, "/users/" + encodeURIComponent(setup.mailbox) + "/sendMail", {
      ...(files.length > 0 ? { timeoutMs: ATTACHMENT_SEND_TIMEOUT_MS } : {}),
      ...timing,
      method: "POST",
      // HTML goes with its plain text as MIME; every other mail keeps the JSON message. A mail with files is always JSON:
      // MIME would be base64 twice and leave far less room under the request limit (so such a mail has one body, the HTML).
      ...(msg.html && files.length === 0
        ? { body: await buildGraphMime(setup.mailbox, outboxId, msg), contentType: "text/plain" }
        : { body: buildGraphMessage(outboxId, msg, files) }),
    });
  } catch (err) {
    throw new AppError(graphMailFailureText(err), graphMailMaybeSent(err) ? MAIL_MAYBE_SENT_CODE : "MAIL_GRAPH_FAILED", 502);
  }
}

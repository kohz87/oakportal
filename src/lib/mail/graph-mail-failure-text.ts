import { GraphError } from "@/lib/graph/graph-error";
import { graphMailMaybeSent } from "./graph-mail-maybe-sent";

// Plain words stored on the outbox row when the Graph send failed. Fixed text and the status or Graph's short code only, never a token,
// a body or Microsoft's message. A timeout, a dropped connection or a 5xx other than 503 may mean Microsoft took the mail, so the text says so.
export function graphMailFailureText(err: unknown): string {
  if (err instanceof GraphError) {
    const code = err.code ? " " + err.code : "";
    if (graphMailMaybeSent(err)) {
      return "Microsoft 365 answered with an error (" + err.status + code + "). The email may have been sent. Check the Sent Items of the shared mailbox before sending it again.";
    }
    if (err.status === 429 || err.status === 503) {
      return "Microsoft 365 was too busy (" + err.status + "). The email was not sent. Try again later.";
    }
    return "Microsoft 365 refused the email (" + err.status + code + "). It was not sent. Check the Microsoft 365 connector in Setup.";
  }
  if (!graphMailMaybeSent(err)) return "Could not reach Microsoft 365. The email was not sent. Check the server's network connection.";
  return "The connection to Microsoft 365 failed while sending. The email may have been sent. Check the Sent Items of the shared mailbox before sending it again.";
}

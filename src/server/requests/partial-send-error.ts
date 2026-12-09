import { ConflictError } from "@/lib/errors";

// Thrown when a document request went out to some recipients and not to others. The request exists and is sent, so a caller that
// is not a person looking at the screen must read this, not retry: a retry would create a second request and mail the others twice.
export class PartialSendError extends ConflictError {
  constructor(
    readonly requestId: string,
    readonly deliveredEmails: string[],
    readonly failedEmails: string[],
    readonly maybeSentEmails: string[] = [],
  ) {
    super(
      "The request was sent, but not every recipient could be emailed." +
        (maybeSentEmails.length > 0 ? " " + maybeSentEmails.length + " may have been sent: check Sent Items in the shared mailbox." : "") +
        (failedEmails.length > 0 ? " Check the outbox." : ""),
    );
  }
}

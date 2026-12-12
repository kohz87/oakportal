import type { EnvelopeView } from "./envelope-types";
import { plannedCompletionCopies } from "./planned-completion-copies";

type MailLineInput = Pick<EnvelopeView, "status" | "events" | "recipients" | "documents" | "completionCopyEmails" | "notifySignersOnCompletion" | "copyCcOnCompletion">;

// What became of the completion emails, one line per outcome, from the envelope trail. An envelope from before these were
// recorded has no such events: it gets the planned line only when nothing is planned, and no claim otherwise.
export function completionMailLines(envelope: MailLineInput): string[] {
  if (envelope.status !== "COMPLETED") return [];
  const events = envelope.events.filter((event) => event.mail === "completion");
  if (events.length === 0) {
    const planned = plannedCompletionCopies(envelope);
    return planned.length === 0 ? ["No completion emails are planned for this envelope."] : [];
  }
  // Events are oldest first, so the last event for each person is their latest outcome.
  const latest = new Map<string, (typeof events)[number]>();
  for (const event of events) latest.set(event.recipientId ?? event.to ?? "", event);
  const nameOf = (event: (typeof events)[number]): string => {
    const recipient = event.recipientId ? envelope.recipients.find((r) => r.id === event.recipientId) : undefined;
    return recipient?.name ?? event.to ?? "an address not recorded";
  };
  const sent: string[] = [];
  const failed: string[] = [];
  const maybe: string[] = [];
  const outbox: string[] = [];
  for (const event of latest.values()) {
    const name = nameOf(event);
    if (event.outbox) outbox.push(name);
    else if (event.action === "EMAIL_FAILED") failed.push(name);
    else if (event.maybeSent) maybe.push(name);
    else sent.push(name);
  }
  const lines: string[] = [];
  if (sent.length > 0) lines.push("Completion emails sent to " + sent.join(", ") + ".");
  if (failed.length > 0) lines.push("Completion emails could not be sent to " + failed.join(", ") + ".");
  if (maybe.length > 0) lines.push("Completion emails may have been sent to " + maybe.join(", ") + ".");
  if (outbox.length > 0) lines.push("Completion emails kept in the local outbox, not sent: " + outbox.join(", ") + ".");
  return lines;
}

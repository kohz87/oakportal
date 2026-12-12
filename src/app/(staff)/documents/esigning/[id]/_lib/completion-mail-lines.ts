import type { EnvelopeView } from "./envelope-types";
import { plannedCompletionCopies } from "./planned-completion-copies";

type MailLineInput = Pick<EnvelopeView, "status" | "events" | "recipients" | "documents" | "completionCopyEmails" | "notifySignersOnCompletion" | "copyCcOnCompletion" | "sender">;

// What became of the completion emails, one line per outcome, from the envelope trail. An envelope from before these were
// recorded has no such events: it gets the planned line only when nothing is planned, and no claim otherwise.
export function completionMailLines(envelope: MailLineInput): string[] {
  if (envelope.status !== "COMPLETED") return [];
  const all = envelope.events.filter((event) => event.mail === "completion");
  // Recorded once when there was no sender to mail: not a mail that failed.
  const events = all.filter((event) => !event.noSender && !event.senderUnknown);
  const senderLines: string[] = [];
  if (all.some((event) => event.noSender)) {
    senderLines.push("No completion email went to the sender: that person is no longer active or has no email address.");
  }
  if (all.some((event) => event.senderUnknown)) {
    senderLines.push("The sender's own completion email was not sent: the sender could not be looked up.");
  }
  if (events.length === 0 && senderLines.length === 0) {
    const planned = plannedCompletionCopies({ ...envelope, sender: null });
    return planned.length === 0 ? ["No completion emails are planned for signers or people in CC."] : [];
  }
  // Events are oldest first, so the last event for each person is their latest outcome.
  const latest = new Map<string, (typeof events)[number]>();
  for (const event of events) latest.set(event.recipientId ?? event.to ?? "", event);
  const nameOf = (event: (typeof events)[number]): string => {
    const recipient = event.recipientId ? envelope.recipients.find((r) => r.id === event.recipientId) : undefined;
    if (recipient) return recipient.name;
    // The sender's own copy has no recipient: name them rather than show their address.
    const sender = envelope.sender;
    if (sender && event.to?.trim().toLowerCase() === sender.email.trim().toLowerCase()) return sender.name || "the sender";
    return event.to ?? "an address not recorded";
  };
  const sent: string[] = [];
  const failed: string[] = [];
  const maybe: string[] = [];
  const notEmailed: string[] = [];
  for (const event of latest.values()) {
    const name = nameOf(event);
    if (event.notEmailed) notEmailed.push(name);
    else if (event.action === "EMAIL_FAILED") failed.push(name);
    else if (event.maybeSent) maybe.push(name);
    else sent.push(name);
  }
  const lines: string[] = [];
  if (sent.length > 0) lines.push("Completion emails sent to " + sent.join(", ") + ".");
  if (failed.length > 0) lines.push("Completion emails could not be sent to " + failed.join(", ") + ".");
  if (maybe.length > 0) lines.push("Completion emails may have been sent to " + maybe.join(", ") + ".");
  if (notEmailed.length > 0) lines.push("No completion email was sent to " + notEmailed.join(", ") + ": email is not set up here.");
  if ([...latest.values()].some((event) => event.noLinks)) {
    lines.push("No download links could be made, because no public address is set up: send the signed files another way.");
  }
  return [...lines, ...senderLines];
}

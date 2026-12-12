import { plannedCompletionCopies } from "./planned-completion-copies";
import type { EnvelopeView } from "./envelope-types";

export interface CompletionMailOutcomes {
  recorded: boolean; // some completion mail is in the trail
  planned: number; // completion mails this envelope is set to send
  sent: string[];
  failed: string[];
  maybeSent: string[];
  notEmailed: string[];
  noLinks: boolean;
  senderNotes: string[]; // why there was no sender to mail
}

// What became of the completion emails, by person, from the recorded trail. Each person counts once, by their latest mail. Names
// are the recipient's, the sender's for their own copy, else the address, else "an address not recorded". A run with no sender to
// mail is noted apart: it is not a mail that failed.
export function completionMailOutcomes(
  envelope: Pick<EnvelopeView, "events" | "recipients" | "documents" | "completionCopyEmails" | "notifySignersOnCompletion" | "copyCcOnCompletion" | "sender">,
): CompletionMailOutcomes {
  const all = envelope.events.filter((event) => event.mail === "completion");
  const events = all.filter((event) => !event.noSender && !event.senderUnknown);
  const senderNotes: string[] = [];
  if (all.some((event) => event.noSender)) senderNotes.push("Not sent: the sender is no longer active or has no email address.");
  if (all.some((event) => event.senderUnknown)) senderNotes.push("Not sent: the sender could not be looked up.");
  const latest = new Map<string, (typeof events)[number]>();
  for (const event of events) latest.set(event.recipientId ?? event.to ?? "", event);
  const outcomes: CompletionMailOutcomes = {
    recorded: events.length > 0,
    // Signers, CC and extra addresses only: an older envelope never mailed its sender.
    planned: plannedCompletionCopies({ ...envelope, sender: null }).length,
    sent: [],
    failed: [],
    maybeSent: [],
    notEmailed: [],
    noLinks: false,
    senderNotes,
  };
  for (const event of latest.values()) {
    const recipient = event.recipientId ? envelope.recipients.find((r) => r.id === event.recipientId) : undefined;
    // The sender's own copy has no recipient: name them rather than show their address.
    const sender = envelope.sender;
    const own = sender && event.to?.trim().toLowerCase() === sender.email.trim().toLowerCase() ? sender.name || "the sender" : null;
    const name = recipient?.name ?? own ?? event.to ?? "an address not recorded";
    if (event.noLinks) outcomes.noLinks = true;
    if (event.notEmailed) outcomes.notEmailed.push(name);
    else if (event.action === "EMAIL_FAILED") outcomes.failed.push(name);
    else if (event.maybeSent) outcomes.maybeSent.push(name);
    else outcomes.sent.push(name);
  }
  return outcomes;
}

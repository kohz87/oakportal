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
}

// What became of the completion emails, by person, from the recorded trail. Each person counts once, by their latest mail. Names
// are the recipient's, else the address, else "an address not recorded".
export function completionMailOutcomes(
  envelope: Pick<EnvelopeView, "events" | "recipients" | "documents" | "completionCopyEmails" | "notifySignersOnCompletion" | "copyCcOnCompletion">,
): CompletionMailOutcomes {
  const events = envelope.events.filter((event) => event.mail === "completion");
  const latest = new Map<string, (typeof events)[number]>();
  for (const event of events) latest.set(event.recipientId ?? event.to ?? "", event);
  const outcomes: CompletionMailOutcomes = {
    recorded: events.length > 0,
    planned: plannedCompletionCopies(envelope).length,
    sent: [],
    failed: [],
    maybeSent: [],
    notEmailed: [],
    noLinks: false,
  };
  for (const event of latest.values()) {
    const recipient = event.recipientId ? envelope.recipients.find((r) => r.id === event.recipientId) : undefined;
    const name = recipient?.name ?? event.to ?? "an address not recorded";
    if (event.noLinks) outcomes.noLinks = true;
    if (event.notEmailed) outcomes.notEmailed.push(name);
    else if (event.action === "EMAIL_FAILED") outcomes.failed.push(name);
    else if (event.maybeSent) outcomes.maybeSent.push(name);
    else outcomes.sent.push(name);
  }
  return outcomes;
}

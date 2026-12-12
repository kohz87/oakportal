import { completionStaleCutoff } from "@/server/esigning/public/completion-stale-cutoff";
import type { EnvelopeView } from "./envelope-types";
import { plannedCompletionCopies, type PlannedCopiesInput } from "./planned-completion-copies";

type PendingInput = PlannedCopiesInput & Pick<EnvelopeView, "status" | "completedAt" | "pdfGenerationStatus" | "events">;

// Whether results of planned completion emails may still be on their way: the files are made (the run is marked done
// before it mails), the envelope completed in the last quarter hour, and some planned address has no recorded result.
// Older envelopes are never waited for, including those from before results were recorded.
export function completionMailPending(envelope: PendingInput, now: Date): boolean {
  if (envelope.status !== "COMPLETED" || envelope.pdfGenerationStatus !== "COMPLETED") return false;
  if (!envelope.completedAt || envelope.completedAt < completionStaleCutoff(now)) return false;
  const emailOf = new Map(envelope.recipients.map((recipient) => [recipient.id, recipient.email]));
  const recorded = new Set(
    envelope.events
      .filter((event) => event.mail === "completion")
      .map((event) => (event.recipientId ? emailOf.get(event.recipientId) : event.to)?.trim().toLowerCase()),
  );
  // A run that had no sender to mail records no address for them, so theirs is not waited for.
  const noSender = envelope.events.some((event) => event.mail === "completion" && (event.noSender || event.senderUnknown));
  return plannedCompletionCopies(noSender ? { ...envelope, sender: null } : envelope).some((copy) => !recorded.has(copy.email.toLowerCase()));
}

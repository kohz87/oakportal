import { completionFailureReason } from "./completion-failure-reason";
import { nextCompletionTryAt } from "./next-completion-try-at";
import { completionStaleCutoff } from "./public/completion-stale-cutoff";
import { MAX_COMPLETION_ATTEMPTS } from "./public/max-completion-attempts";

export type CompletionState =
  | { kind: "preparing" }
  | { kind: "ready" }
  | { kind: "failed"; reason: string; nextTryAt: Date | null };

// What a person needs to know about the signed files of a completed envelope: being made, ready, or failed (with the
// next automatic try, or none once the automatic tries are used up). Null when the envelope is not completed, or is an
// old completed envelope with no files and no run record, which shows nothing rather than a wrong claim.
export function completionState(
  envelope: {
    status: string;
    completedAt?: Date | null;
    pdfGenerationStatus?: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED" | null;
    pdfGenerationAttempts?: number;
    pdfGenerationClaimedAt?: Date | null;
    pdfGenerationError?: string | null;
    artifacts: readonly unknown[];
  },
  now: Date,
): CompletionState | null {
  if (envelope.status !== "COMPLETED") return null;
  const failed = (reason: string): CompletionState => {
    const attempts = envelope.pdfGenerationAttempts ?? 0;
    return { kind: "failed", reason, nextTryAt: attempts < MAX_COMPLETION_ATTEMPTS ? nextCompletionTryAt(now) : null };
  };
  const status = envelope.pdfGenerationStatus ?? null;
  if (status === null) return envelope.artifacts.length > 0 ? { kind: "ready" } : null;
  if (status === "COMPLETED") return { kind: "ready" };
  if (status === "FAILED") return failed(completionFailureReason(envelope.pdfGenerationError ?? null));
  if (status === "PROCESSING") {
    const claimedAt = envelope.pdfGenerationClaimedAt ?? null;
    if (claimedAt !== null && claimedAt < completionStaleCutoff(now)) return failed("The last run stopped before it finished.");
    return { kind: "preparing" };
  }
  const completedAt = envelope.completedAt ?? null;
  if (completedAt !== null && completedAt < completionStaleCutoff(now)) return failed("The files have not been made yet.");
  return { kind: "preparing" };
}

import type { FieldRule } from "../engine/types";

// A batch item that was still generating when Oakcloud was read is marked FAILED and its claim cleared, so nothing resumes it.
export const BATCH_ITEM_RULES: FieldRule[] = [
  { to: "status", transform: (v) => (v === "GENERATING" ? "FAILED" : v) },
  { to: "generationAttemptId", transform: () => null },
  { to: "generationClaimedAt", transform: () => null },
];

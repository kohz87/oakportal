export type ApplyOutcome = "APPLIED" | "PARTIAL" | "NOTHING";

// What an apply run achieved: every accepted field applied, some of them, or none.
// The proposal status becomes APPLIED or PARTIAL to match; NOTHING releases the claim instead.
export function applyOutcome(accepted: number, applied: number): ApplyOutcome {
  if (applied === 0) return "NOTHING";
  return applied >= accepted ? "APPLIED" : "PARTIAL";
}

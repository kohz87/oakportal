import { createHash } from "node:crypto";

// A deterministic id for one outside effect, derived from the step's effect key and a label ("proposal", "task", ...). Creating the same
// thing again finds the same id, so a unique violation means it was already done. Shaped like a cuid: a letter and 32 hex digits.
export function idForEffect(effectKey: string, label: string): string {
  return "a" + createHash("sha256").update(effectKey + ":" + label).digest("hex").slice(0, 32);
}

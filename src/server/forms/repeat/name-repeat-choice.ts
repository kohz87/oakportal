import { resolveRepeatChoiceLabel } from "./resolve-repeat-choice-label";

// A dropdown whose choices come from a repeating section stores an id ("new-person:1"). This gives the person's name instead, for
// one answer or for one slot per entry; a value with no name (or any other value) comes back as it was.
export function nameRepeatChoice(validation: unknown, value: unknown, answers: Record<string, unknown>): unknown {
  if (Array.isArray(value)) return value.map((slot) => (typeof slot === "string" ? (resolveRepeatChoiceLabel(validation, slot, answers) ?? slot) : slot));
  if (typeof value !== "string") return value;
  return resolveRepeatChoiceLabel(validation, value, answers) ?? value;
}

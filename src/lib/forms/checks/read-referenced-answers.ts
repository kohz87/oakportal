// Reads the answers a date box depends on from the form's controls, the way the person sees them. A question that is hidden by a rule
// has its controls switched off, so its old answer is not used; a group of radio buttons gives the ticked one.
import { answerInputName } from "@/server/forms/public/answer-input-name";

export interface NamedControls {
  namedItem(name: string): unknown;
}

interface ControlLike {
  value?: unknown;
  options?: unknown;
  item?: (index: number) => ControlLike | null;
  closest?: (selector: string) => { disabled?: boolean } | null;
}

// A question a rule has hidden sits in a switched-off group (its wrapper), so its old answer is not used. A box that is only
// switched off itself, such as a read-only choice, still has its answer.
export function readReferencedAnswers(controls: NamedControls, keys: readonly string[]): Record<string, unknown> {
  const known: Record<string, unknown> = {};
  for (const key of keys) {
    const found = controls.namedItem(answerInputName(key)) as ControlLike | null;
    if (!found) continue;
    // A group of radio buttons (a list with items, not a dropdown): its first button stands for the group.
    const probe = typeof found.item === "function" && found.options === undefined ? (found.item(0) ?? found) : found;
    if (typeof probe.closest === "function" && probe.closest("fieldset[data-rule-key]")?.disabled === true) continue;
    if ("value" in found) known[key] = found.value;
  }
  return known;
}

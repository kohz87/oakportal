import type { FieldChoice } from "@/lib/forms/options/field-choice";
import type { RuleTarget } from "../rules/evaluate-field-rule";
import type { ChoiceAnswerEntry, StoredChoiceAnswer } from "./choice-answer-types";
import { checkChoiceEntry } from "./check-choice-entry";
import { isOptionShown } from "./is-option-shown";
import { matchChoiceLabel } from "./match-choice-label";
import { matchChoiceOption } from "./match-choice-option";
import { minSelectedMessage } from "./min-selected-message";
import { readChoiceAnswer } from "./read-choice-answer";
import { serializeChoiceEntry } from "./serialize-choice-entry";

export interface ChoiceAnswerField {
  type: string;
  label: string | null;
  isRequired: boolean;
  options: readonly FieldChoice[];
  minSelected: number | null;
  allowCustom: boolean;
}

export interface ChoiceAnswerOutcome {
  value: StoredChoiceAnswer | StoredChoiceAnswer[] | null;
  error: string | null;
}

const CUSTOM_LIMIT = 500;

// Checks a choice answer (single, multiple or dropdown) and returns the value in Oakcloud's stored shape, in option order.
// A half-finished save (partial) asks for no Other text and no minimum. Blank: null, and an error when required. Pure over its arguments, so it can run once per repeat entry.
export function checkChoiceAnswer(
  field: ChoiceAnswerField,
  raw: unknown,
  answers: Record<string, unknown>,
  fields: readonly RuleTarget[],
  partial = false,
): ChoiceAnswerOutcome {
  const multiple = field.type === "MULTIPLE_CHOICE";
  const picks = readChoiceAnswer(raw);
  // An always-ticked choice whose own rule does not hold is not on offer; the server adds it for the browser, so it is left out
  // here rather than refused (the person could not untick it).
  const offered = multiple
    ? picks.filter((pick) => {
        const option = matchChoiceOption(field.options, pick.value);
        return !(option && option.requiredSelected && !isOptionShown(option, answers, fields));
      })
    : picks;
  const chosen = multiple ? offered : picks.slice(0, 1);
  if (chosen.length === 0) {
    // No choice is on offer (every one is ruled out, an always-ticked one that was posted included): there is
    // nothing the person could answer, so a required question is not asked for.
    if (!field.options.some((option) => isOptionShown(option, answers, fields))) return { value: null, error: null };
    return { value: null, error: field.isRequired ? "This question is required." : null };
  }
  if (!multiple && picks.length > 1) return { value: null, error: "Choose from the list." };

  const kept: { index: number; entry: StoredChoiceAnswer }[] = [];
  const pickedValues = new Set<string>();
  for (const pick of chosen) {
    const found = matchChoiceOption(field.options, pick.value)
      ?? (field.type === "DROPDOWN" ? matchChoiceLabel(field.options, pick.value) : null);
    // A dropdown holds one plain value per option and lists every one (as Oakcloud does), so an imported Other box, nested choices or
    // show rule on an option is not applied.
    const option = found && field.type === "DROPDOWN" ? { ...found, allowTextInput: false, childOptions: [], condition: null } : found;
    if (!option) {
      if (field.type === "DROPDOWN" && field.allowCustom) {
        if (pick.value.length > CUSTOM_LIMIT) return { value: null, error: "Keep this answer to 500 characters or fewer." };
        kept.push({ index: Number.MAX_SAFE_INTEGER, entry: pick.value });
        continue;
      }
      return { value: null, error: multiple ? "Choose from the list." : "Choose one of the options." };
    }
    if (!isOptionShown(option, answers, fields)) return { value: null, error: '"' + option.label + '" is not available with your other answers.' };
    const resolved: ChoiceAnswerEntry = { value: option.value, detailText: pick.detailText, children: pick.children };
    const problem = checkChoiceEntry(option, resolved, partial);
    if (problem) return { value: null, error: problem };
    pickedValues.add(option.value);
    kept.push({ index: field.options.indexOf(found as FieldChoice), entry: serializeChoiceEntry(resolved) });
  }

  for (const option of field.options) {
    if (multiple && option.requiredSelected && isOptionShown(option, answers, fields) && !pickedValues.has(option.value)) {
      return { value: null, error: '"' + option.label + '" must stay ticked.' };
    }
  }
  if (!partial && multiple && field.minSelected !== null && pickedValues.size < field.minSelected) {
    return { value: null, error: minSelectedMessage(field.label, field.minSelected) };
  }
  kept.sort((a, b) => a.index - b.index);
  if (!multiple) return { value: kept[0]?.entry ?? null, error: null };
  return { value: kept.map((item) => item.entry), error: null };
}

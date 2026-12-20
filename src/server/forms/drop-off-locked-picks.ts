import type { AnswerField } from "./answer-types";
import { isOptionShown } from "./choices/is-option-shown";

// The answers with every always-ticked choice that is not on offer (its own show rule fails) taken out of a multiple-choice
// list, so a rule that waits for it is judged the way the page judges it. A copy: the input is never changed.
export function dropOffLockedPicks(fields: readonly AnswerField[], answers: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...answers };
  for (const field of fields) {
    const rules = field.choiceRules;
    const list = out[field.key];
    if (!rules || field.type !== "MULTIPLE_CHOICE" || !Array.isArray(list)) continue;
    out[field.key] = list.filter((pick) => {
      const value = typeof pick === "string" ? pick : (pick as { value?: unknown } | null)?.value;
      const option = rules.options.find((candidate) => candidate.value.trim() === String(value ?? "").trim());
      return !(option && option.requiredSelected && !isOptionShown(option, answers, fields));
    });
  }
  return out;
}

import type { AnswerField } from "./answer-types";
import { isAnswerable } from "./answerable-types";
import { isAnswered } from "./is-answered";
import { pruneHiddenAnswers } from "./rules/prune-hidden-answers";

export interface DropoffRow {
  fieldKey: string;
  label: string;
  /** How many people got to this question: everyone who submitted, plus each saved draft that reached it. */
  reached: number;
  /** How many saved drafts last stopped at this question. */
  stopped: number;
}

// For each saved draft, the first visible question still unanswered is where that person stopped; they reached every question
// up to and including it. A draft with every question answered stopped nowhere (it only needs submitting) and reached all of
// them, as did everyone who submitted.
export function computeDropoff(fields: readonly AnswerField[], drafts: readonly Record<string, unknown>[], submitted = 0): DropoffRow[] {
  const questions = fields.filter((field) => isAnswerable(field.type));
  const stoppedAt = new Map<string, number>();
  const reached = new Array<number>(questions.length).fill(submitted);
  for (const answers of drafts) {
    const { hidden } = pruneHiddenAnswers(fields, answers);
    const stop = questions.findIndex((field) => !hidden.has(field.key) && !isAnswered(answers[field.key]));
    const last = stop === -1 ? questions.length - 1 : stop;
    for (let index = 0; index <= last; index += 1) reached[index] += 1;
    if (stop !== -1) stoppedAt.set(questions[stop].key, (stoppedAt.get(questions[stop].key) ?? 0) + 1);
  }
  return questions.map((field, index) => ({
    fieldKey: field.key,
    label: field.label ?? field.key,
    reached: reached[index],
    stopped: stoppedAt.get(field.key) ?? 0,
  }));
}

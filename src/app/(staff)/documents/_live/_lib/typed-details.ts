import { isTypedIdKey } from "@/lib/live-doc/is-typed-id-key";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { printFieldValue } from "@/lib/live-doc/print-field-value";
import type { PersonQuestionSpec } from "@/lib/templates/company-answers/company-answer-types";
import { isMaskedId } from "@/lib/templates/is-masked-id";
import type { LiveValues } from "./set-live-values";
import { typedValue } from "./typed-value";

export type TypedPerson = { text: string; details?: Record<string, string> };

// The other details of a person whose name is typed: as they go into the document, and as their boxes show them. A masked ID number nobody
// touched keeps whose it is, so it still prints in full; under another name the number of the person before goes, and is never typed dots.
export function typedDetails(question: PersonQuestionSpec, state: LiveState, answer: TypedPerson): { values: LiveValues; details: Record<string, string> } {
  const sameName = state.fields[question.key]!.value === answer.text;
  const all = question.details.map((detail) => {
    const typed = answer.details?.[detail.key] ?? "";
    const { value, source, sourceNote, idKey } = state.fields[detail.key]!;
    if (!isMaskedId(typed)) return { key: detail.key, typed, value: typedValue(printFieldValue(detail, typed)) };
    if (typed === value && idKey && (sameName || isTypedIdKey(idKey))) return { key: detail.key, typed, value: { value, source, sourceNote, idKey } };
    return { key: detail.key, typed: "", value: typedValue("") };
  });
  return { values: Object.fromEntries(all.map((one) => [one.key, one.value])), details: Object.fromEntries(all.map((one) => [one.key, one.typed])) };
}

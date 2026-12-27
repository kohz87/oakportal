import { typedCodeProblem } from "@/lib/templates/gone/typed-code-problem";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import type { LiveState } from "./live-state-schema";
import { personFieldLabel } from "./person-field-label";

export type CodeAnswer = { key: string; person: { list: string; key: string } | null; label: string; value: string; problem: string };

// The values of a document that hold a code which prints as it stands (typed-code-problem.ts): answers, and details of its people. The text for its resolutions stands in the document as wording, so it is put right there.
export function listCodeAnswers(state: LiveState): CodeAnswer[] {
  const of = (key: string, value: string, label: () => string, person: CodeAnswer["person"] = null): CodeAnswer[] => {
    const problem = typedCodeProblem(value);
    return problem ? [{ key, person, label: label(), value, problem }] : [];
  };
  const answers = Object.entries(state.fields).flatMap(([key, field]) => (key === RESOLUTIONS_TEXT_KEY ? [] : of(key, field.value, () => field.label)));
  const people = Object.entries(state.people).flatMap(([list, all]) =>
    all.flatMap((one) => Object.entries(one.fields).flatMap(([key, field]) => of(key, field.value, () => personFieldLabel(list, key, state.itemFields) + (key === "name" ? "" : " of " + (one.fields.name?.value ?? "")), { list, key: one.key }))),
  );
  return [...answers, ...people];
}

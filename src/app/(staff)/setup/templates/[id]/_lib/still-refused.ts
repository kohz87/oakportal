import { templateTextProblem } from "@/lib/templates/sections/template-text-problem";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { TemplateActionState } from "../../../_lib/template-action-state";
import type { TemplateValues } from "./template-values";

export type TemplateOnPage = { values: TemplateValues; doc: TiptapNode };

// What is left of a refused publish. What the server said about a detail goes with that detail, and what it said about the text goes once that is right, when the page can see that for itself. Any other reason, such as one that lies in
// the library, stays until the next publish: no typing says that it was put right.
export function stillRefused(state: TemplateActionState, sent: TemplateOnPage, now: TemplateOnPage): TemplateActionState | null {
  const { fieldErrors = {} } = state;
  const wrong = Object.entries(fieldErrors);
  if (wrong.length === 0) return state;
  const left = wrong.flatMap(([key, words]): [string, string[]][] => {
    if (Object.hasOwn(sent.values, key)) return now.values[key as keyof TemplateValues] === sent.values[key as keyof TemplateValues] ? [[key, words]] : [];
    if (key !== "contentJson" || !templateTextProblem(sent.doc)) return [[key, words]];
    const problem = templateTextProblem(now.doc);
    return problem ? [[key, [problem]]] : [];
  });
  if (left.length === 0) return null;
  const isSame = left.length === wrong.length && left.every(([key, [first]]) => first === fieldErrors[key]?.[0]);
  return isSame ? state : { ok: false, fieldErrors: Object.fromEntries(left) };
}

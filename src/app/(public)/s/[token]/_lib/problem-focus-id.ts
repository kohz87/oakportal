import type { FieldProblem } from "@/server/esigning/public/plan-field-values";

// The id of the element to focus after a refused attempt: the first wrong field this signer can act on, in reading order
// (the order the server lists them). A missing signature or initials focuses that pad's area.
export function problemFocusId(problems: FieldProblem[], ownFields: ReadonlySet<string>): string | null {
  const first = problems.find((p) => ownFields.has(p.fieldId));
  if (!first) return null;
  if (first.why === "signature") return "signature-area";
  return first.why === "initials" ? "initials-area" : "answer-" + first.fieldId;
}

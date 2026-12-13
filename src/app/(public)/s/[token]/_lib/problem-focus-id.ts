import type { FieldProblem } from "@/server/esigning/public/plan-field-values";

// The field to bring into view after a refused attempt: the first wrong field this signer can act on, in reading order
// (the order the server lists them). A missing signature or initials lands on its first box.
export function problemFocusId(problems: FieldProblem[], ownFields: ReadonlySet<string>): string | null {
  return problems.find((p) => ownFields.has(p.fieldId))?.fieldId ?? null;
}

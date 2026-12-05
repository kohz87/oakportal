import ts from "typescript";
import { jsxAttribute } from "./jsx-attribute";
import { jsxTag } from "./jsx-tag";
import { parseTsx } from "./parse-tsx";
import type { Violation } from "./violation";
import { walkNodes } from "./walk-nodes";

// Names that hold the whole-form error.
const FORM_ERROR = new Set(["error", "formError", "errorMessage"]);

// Rule: a <FieldMessages messages={...}> comes from fieldErrors only. Feeding it the whole-form error (state.error) shows that
// error under one box. Send form-level errors to <FormError> or <FormSummary>.
export function fieldErrorsOnly(path: string, text: string): Violation[] {
  if (!text.includes("<FieldMessages")) return [];
  const source = parseTsx(path, text);
  const hits: Violation[] = [];
  walkNodes(source, (node) => {
    const tag = jsxTag(node);
    if (!tag || tag.tagName.getText() !== "FieldMessages") return;
    const value = jsxAttribute(tag, "messages")?.initializer;
    if (!value || !ts.isJsxExpression(value) || !value.expression) return;
    let bad: string | undefined;
    walkNodes(value.expression, (inner) => {
      if (ts.isPropertyAccessExpression(inner) && FORM_ERROR.has(inner.name.text)) bad = inner.getText();
      else if (ts.isIdentifier(inner) && FORM_ERROR.has(inner.text) && !(ts.isPropertyAccessExpression(inner.parent) && inner.parent.name === inner)) bad = inner.text;
    });
    if (bad) hits.push({ line: source.getLineAndCharacterOfPosition(tag.getStart()).line + 1, message: "<FieldMessages messages> is fed from the form-wide error (" + bad + "). Feed it fieldErrors only, and show form-level errors with <FormError> or <FormSummary>." });
  });
  return hits;
}

import ts from "typescript";

// An attribute's value as source text: the contents of a plain string ("reason"), the expression inside braces ({errors.reason}),
// "true" for a bare attribute (required), and undefined when the attribute is not there.
export function attributeText(attribute: ts.JsxAttribute | undefined): string | undefined {
  if (!attribute) return undefined;
  const value = attribute.initializer;
  if (!value) return "true";
  if (ts.isStringLiteral(value)) return value.text;
  if (ts.isJsxExpression(value) && value.expression) {
    const inner = value.expression;
    return ts.isStringLiteralLike(inner) ? inner.text : inner.getText();
  }
  return undefined;
}

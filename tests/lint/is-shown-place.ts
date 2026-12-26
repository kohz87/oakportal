import ts from "typescript";

// Properties and attributes whose text a person reads.
const SHOWN_NAMES = new Set(["label", "title", "subtitle", "description", "text", "heading", "emptyText", "placeholder", "hint", "reason", "tooltip", "message", "noun", "singular", "plural", "aria-label", "alt", "summary"]);
// Tables of words, such as DELETE_KIND_LABEL or REF_NOUNS.
const WORD_TABLE = /(LABELS?|NOUNS?|WORDS?|TITLES?|SAID|NAMES|TEXTS?|PLAIN)$/;

// Whether a text stands where a person reads it: words in JSX, a label or title, an entry of a table of words, or a counted noun.
export function isShownPlace(node: ts.Node): boolean {
  const { parent } = node;
  if (ts.isJsxText(node)) return true;
  if (ts.isConditionalExpression(parent)) return parent.condition !== node && isShownPlace(parent);
  if (ts.isParenthesizedExpression(parent) || ts.isAsExpression(parent)) return isShownPlace(parent);
  if (ts.isJsxAttribute(parent)) return SHOWN_NAMES.has(parent.name.getText());
  if (ts.isJsxExpression(parent)) return !ts.isJsxAttribute(parent.parent) || SHOWN_NAMES.has(parent.parent.name.getText());
  if (ts.isCallExpression(parent)) return parent.expression.getText() === "countNoun";
  if (!ts.isPropertyAssignment(parent) || parent.initializer !== node) return false;
  if (SHOWN_NAMES.has(parent.name.getText().replace(/["']/g, ""))) return true;
  let table: ts.Node = parent.parent.parent;
  while (ts.isAsExpression(table) || ts.isSatisfiesExpression(table)) table = table.parent;
  return ts.isVariableDeclaration(table) && WORD_TABLE.test(table.name.getText());
}

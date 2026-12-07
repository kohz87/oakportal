import ts from "typescript";
import { parseTsx } from "./parse-tsx";
import type { Violation } from "./violation";
import { walkNodes } from "./walk-nodes";

// Common counted nouns. Kept short and to the point so the rule does not misfire on other words.
const NOUNS = "documents|files|tasks|items|rows|records|entries|companies|contacts|invoices|agreements|services|users|members|fields|results|matches|pages|reminders|templates|attachments|recipients|signers|people|comments|notes";
const AFTER_COUNT = new RegExp("^ (" + NOUNS + ")\\b");
// A number: n, count, total, rows.length, a name ending in Count or Total.
const COUNT_LIKE = /^(\w+\.)*(n|count|total|length|\w*Count|\w*Total)$|\.length$/;

// Rule: a counted noun in a message ("3 documents") is built with countNoun() from "@/lib/labels/count-noun", so one reads
// "1 document", not "1 documents". Replace the template or the + join with countNoun(n, "document").
export function countNounHelper(path: string, text: string): Violation[] {
  if (path === "src/lib/labels/count-noun.ts" || !new RegExp("\\b(" + NOUNS + ")\\b").test(text)) return [];
  const source = parseTsx(path, text);
  const hits: Violation[] = [];
  const note = (node: ts.Node, noun: string) =>
    hits.push({ line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1, message: 'Counted noun "' + noun + '" written by hand. Use countNoun(count, "singular") from @/lib/labels/count-noun, so one reads "1 document". For an irregular plural pass it as the third argument: countNoun(n, "entry", "entries"), "company"/"companies", "person"/"people".' });
  walkNodes(source, (node) => {
    if (ts.isTemplateExpression(node)) {
      node.templateSpans.forEach((span) => {
        const found = AFTER_COUNT.exec(span.literal.text);
        if (found && COUNT_LIKE.test(span.expression.getText())) note(span, found[1]);
      });
    } else if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken && ts.isStringLiteralLike(node.right)) {
      const found = AFTER_COUNT.exec(node.right.text);
      // In "of " + total + " items" the left side is ("of " + total): the number is its last operand.
      const before = ts.isBinaryExpression(node.left) && node.left.operatorToken.kind === ts.SyntaxKind.PlusToken ? node.left.right : node.left;
      if (found && !ts.isStringLiteralLike(before) && COUNT_LIKE.test(before.getText())) note(node, found[1]);
    }
  });
  return hits;
}

import ts from "typescript";
import { jsxTag } from "./jsx-tag";
import { parseTsx } from "./parse-tsx";
import type { Violation } from "./violation";
import { walkNodes } from "./walk-nodes";

// Rule: a file that gives a component a function as its child (a <MoreMenu> body) starts with "use client". From a server
// component React refuses the function when the page is opened, and no unit test shows it (renderToStaticMarkup accepts it).
export function functionChildInClient(path: string, text: string): Violation[] {
  const source = parseTsx(path, text);
  const first = source.statements[0];
  if (first && ts.isExpressionStatement(first) && ts.isStringLiteral(first.expression) && first.expression.text === "use client") return [];
  const hits: Violation[] = [];
  walkNodes(source, (node) => {
    if (!ts.isJsxElement(node)) return;
    const name = jsxTag(node)?.tagName.getText() ?? "";
    const hasFunction = node.children.some(
      (child) => ts.isJsxExpression(child) && child.expression !== undefined && (ts.isArrowFunction(child.expression) || ts.isFunctionExpression(child.expression)),
    );
    if (!/^[A-Z]/.test(name) || !hasFunction) return;
    hits.push({ line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1, message: "<" + name + '> gets a function as its child, but the file is not a client component, so the page fails when opened. Start the file with "use client".' });
  });
  return hits;
}

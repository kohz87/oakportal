import ts from "typescript";
import { parseTsx } from "./parse-tsx";
import type { Violation } from "./violation";
import { walkNodes } from "./walk-nodes";

// Rule: a cookie's Secure flag never comes from process.env.NODE_ENV, directly or through a constant in the same file. A
// plain-HTTP install runs in production mode, and its browser drops a Secure cookie (the toasts went missing). Use
// isCookieSecure() from "@/lib/auth".
export function cookieSecureFromEnv(path: string, text: string): Violation[] {
  if (!text.includes("NODE_ENV") || !/secure/i.test(text)) return [];
  const source = parseTsx(path, text);
  const hits: Violation[] = [];
  const fromEnv = new Set<string>();
  const mentionsEnv = (node: ts.Node) => {
    let found = node.getText().includes("NODE_ENV");
    walkNodes(node, (inner) => void (ts.isIdentifier(inner) && fromEnv.has(inner.text) && (found = true)));
    return found;
  };
  const declared = (node: ts.Node): node is ts.VariableDeclaration => ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && !!node.initializer;
  // Constants built from NODE_ENV, and constants built from those (twice is enough for any real chain).
  for (let pass = 0; pass < 2; pass++) {
    walkNodes(source, (node) => void (declared(node) && mentionsEnv(node.initializer!) && fromEnv.add(node.name.getText())));
  }
  const note = (node: ts.Node, named: string) =>
    hits.push({ line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1, message: "Cookie Secure flag tied to NODE_ENV (" + named + "). Use isCookieSecure() from @/lib/auth, which follows the real scheme of the install." });
  walkNodes(source, (node) => {
    if ((ts.isPropertyAssignment(node) || ts.isVariableDeclaration(node)) && /secure/i.test(node.name.getText()) && node.initializer && mentionsEnv(node.initializer)) note(node, node.name.getText());
    else if (ts.isShorthandPropertyAssignment(node) && /secure/i.test(node.name.text) && fromEnv.has(node.name.text)) note(node, node.name.text);
  });
  return hits;
}

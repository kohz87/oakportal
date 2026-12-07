import ts from "typescript";
import { parseTsx } from "./parse-tsx";
import type { Violation } from "./violation";

// Rule: a "use server" or "use client" directive is the first statement of the file (comments may come above it). After an import
// it is only a string, so the file silently stops being a server action or a client component (and a client bundle can pull in
// server code). Move the directive to the top, above every import.
export function directiveFirst(path: string, text: string): Violation[] {
  if (!/["']use (server|client)["']/.test(text)) return [];
  const source = parseTsx(path, text);
  const hits: Violation[] = [];
  let prologue = true;
  for (const statement of source.statements) {
    const isString = ts.isExpressionStatement(statement) && ts.isStringLiteral(statement.expression);
    if (!isString) prologue = false;
    else if (!prologue && /^use (server|client)$/.test((statement.expression as ts.StringLiteral).text)) {
      hits.push({ line: source.getLineAndCharacterOfPosition(statement.getStart()).line + 1, message: 'The "' + (statement.expression as ts.StringLiteral).text + '" directive is not the first statement, so it does nothing. Move it above every import.' });
    }
  }
  return hits;
}

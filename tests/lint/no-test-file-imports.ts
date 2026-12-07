import ts from "typescript";
import { parseTsx } from "./parse-tsx";
import type { Violation } from "./violation";
import { walkNodes } from "./walk-nodes";

// Rule: a test file never imports another test file; vitest would run the imported tests again inside the importer. Move what is
// shared into a non-test module (for example tests/helpers/ or a next-to-it helper file) and import that.
export function noTestFileImports(path: string, text: string): Violation[] {
  if (!/\.test(\.tsx?)?["']/.test(text)) return [];
  const source = parseTsx(path, text);
  const hits: Violation[] = [];
  const note = (specifier: ts.Node | undefined) => {
    if (specifier && ts.isStringLiteralLike(specifier) && /\.test(\.tsx?)?$/.test(specifier.text)) {
      hits.push({ line: source.getLineAndCharacterOfPosition(specifier.getStart()).line + 1, message: 'Imports the test file "' + specifier.text + '", which runs its tests a second time. Move the shared helper into a non-test file and import that.' });
    }
  };
  walkNodes(source, (node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) note(node.moduleSpecifier);
    else if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || node.expression.getText() === "require")) note(node.arguments[0]);
  });
  return hits;
}

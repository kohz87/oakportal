import ts from "typescript";

// The syntax tree of a .ts or .tsx source text (with parent links, so a rule can walk upward).
export function parseTsx(path: string, text: string): ts.SourceFile {
  return ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, path.endsWith(".ts") ? ts.ScriptKind.TS : ts.ScriptKind.TSX);
}

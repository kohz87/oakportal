import ts from "typescript";
import { isShownPlace } from "./is-shown-place";
import { parseTsx } from "./parse-tsx";
import type { Violation } from "./violation";
import { walkNodes } from "./walk-nodes";

// What people used to read where they now read "section".
const OLD_WORDS = /\b(partials?|(?:sub-?)?clauses?|resolution presets?|preset resolutions?|standard resolutions?|new from sections|required sections?)\b/i;
// Where "Required" alone would be said of a section that is always on. Questions of a form and stages of a task are required.
const SECTION_PLACES = /\/(_live|generate|live-doc|sections|templates)\//;

// Rule: a person reads "section", never partial, clause, standard clause or resolution preset, and "Always on", never "Required". Those are stored names only (the kind
// "partial", the permission "partials", {{> name}}, PARTIAL_CREATED); a code that reaches a screen goes through shownCode (src/lib/labels/shown-code.ts). This reads whole
// texts: strings, templates and the words in JSX. A lone lower-case word is a stored name, unless it stands where a person reads it.
export function sectionWords(path: string, text: string): Violation[] {
  const source = parseTsx(path, text);
  const hits: Violation[] = [];
  walkNodes(source, (node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isLiteralTypeNode(node)) return false;
    const read = ts.isTemplateExpression(node)
      ? node.head.text + node.templateSpans.map((span) => "…" + span.literal.text).join("")
      : ts.isStringLiteralLike(node) || ts.isJsxText(node) ? node.text : "";
    const said = read.trim();
    const isLabel = said === "Required" && SECTION_PLACES.test(path);
    const old = isLabel ? said : OLD_WORDS.exec(said)?.[0];
    if (!old || !(isLabel || /\s|^[A-Z][a-z]+$/.test(said) || isShownPlace(node))) return;
    const start = node.getStart(source) + (ts.isJsxText(node) ? node.text.length - node.text.trimStart().length : 0);
    hits.push({ line: source.getLineAndCharacterOfPosition(start).line + 1, message: 'A person reads "' + old + '" in "' + said.replace(/\s+/g, " ").slice(0, 160) + '". Say ' + (isLabel ? '"Always on".' : '"section".') });
  });
  return hits;
}

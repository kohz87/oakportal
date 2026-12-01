import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import * as enums from "../src/generated/prisma/enums";

// Staff and clients read plain words, never codes: no ACTIVE, PROSPECT, E_SIGNED_PACKAGE or SHARE_LINK on screen. This reads
// every .tsx file and flags a code written as text inside JSX, or as the value of a visible JSX attribute or of a label, title
// or description property. It cannot see a code that arrives in a variable at run time; those go through codeLabel
// (src/lib/labels/code-labels.ts), which the second test checks for every database enum value.

const SHOWN_ATTRIBUTES = new Set(["title", "label", "aria-label", "placeholder", "alt", "description", "subtitle", "emptyText", "text", "heading", "tooltip", "hint", "reason", "summary"]);
const SHOWN_PROPERTIES = new Set(["label", "title", "subtitle", "description", "text", "heading", "emptyText", "placeholder", "hint", "reason", "tooltip", "message", "name"]);
// Real words, names and standards that are written in capitals on purpose.
const CAPITAL_WORDS = new Set(["UEN", "NRIC", "FIN", "ACRA", "AGM", "EGM", "ECI", "GST", "IRAS", "CPF", "PDF", "CSV", "SMS", "SMTP", "MCP", "API", "URL", "ID", "OK", "AI", "PNG", "JPG", "SGD", "USD", "EUR", "GBP", "HTML", "XBRL", "TLS", "SSL", "DNS", "IP", "KYC", "AML", "CDD", "SSIC", "FYE", "FY", "YA", "AR", "CEO", "CFO", "POC", "IR8A", "IR8S", "S", "A4", "ISO", "PIN", "OTP", "SPF", "DKIM", "DMARC", "ASCII", "UTF", "BOM", "XLSX", "DOCX", "JSON", "YAML", "VAT", "MYOB", "B", "I", "U"]);
const ENUM_VALUES = new Set(Object.values(enums).flatMap((group) => (typeof group === "object" && group ? Object.values(group as Record<string, string>) : [])).filter((value) => /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/.test(value)));

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "generated" ? [] : files(path);
    return /\.tsx$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });
}

// A shown string that is nothing but a code: PROSPECT, E_SIGNED_PACKAGE, or a sentence holding an underscore code.
function codeIn(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const underscore = /\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/.exec(trimmed);
  if (underscore && !CAPITAL_WORDS.has(underscore[0])) return underscore[0];
  if (/^[A-Z][A-Z0-9]*$/.test(trimmed) && ENUM_VALUES.has(trimmed) && !CAPITAL_WORDS.has(trimmed)) return trimmed;
  return null;
}

function hitsIn(path: string): string[] {
  const source = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const hits: string[] = [];
  const note = (node: ts.Node, text: string) => {
    const code = codeIn(text);
    if (code) hits.push(path + ":" + (source.getLineAndCharacterOfPosition(node.getStart()).line + 1) + " " + code);
  };
  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node)) note(node, node.text);
    else if (ts.isJsxAttribute(node) && node.initializer && ts.isStringLiteral(node.initializer) && SHOWN_ATTRIBUTES.has(node.name.getText())) note(node, node.initializer.text);
    else if (ts.isJsxExpression(node) && node.expression && (ts.isStringLiteral(node.expression) || ts.isNoSubstitutionTemplateLiteral(node.expression)) && ts.isJsxElement(node.parent)) note(node, node.expression.text);
    else if (ts.isPropertyAssignment(node) && ts.isStringLiteralLike(node.initializer) && SHOWN_PROPERTIES.has(node.name.getText())) note(node, node.initializer.text);
    ts.forEachChild(node, visit);
  };
  visit(source);
  return hits;
}

describe("codes on screen", () => {
  it("never writes an ALL_CAPS code as visible text in a component", () => {
    expect(files("src").flatMap(hitsIn)).toEqual([]);
  }, 120_000);
});

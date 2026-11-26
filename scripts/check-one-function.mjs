#!/usr/bin/env node
// Fails when a source file declares more than one top-level function, class,
// or arrow/function-expression value (React components included).
// Scans src/, prisma/, scripts/ and tests/. Skips *.test.ts, *.d.ts,
// src/app/**/route.ts, src/generated and prisma/migrations. Files listed in
// scripts/one-function-exceptions.json are skipped.
import { readFile, readdir } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

async function main() {
  const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const SCAN_DIRS = ["src", "prisma", "scripts", "tests"];
  const SKIP_PATHS = new Set(["src/generated", "prisma/migrations"]);
  const EXCEPTIONS_FILE = "scripts/one-function-exceptions.json";

  const toRel = (full) => relative(ROOT, full).split(sep).join("/");

  const isScanned = (rel) => {
    if (!/\.(ts|tsx|mjs)$/.test(rel)) return false;
    if (rel.endsWith(".test.ts") || rel.endsWith(".d.ts")) return false;
    if (rel.startsWith("src/app/") && /(^|\/)route\.ts$/.test(rel)) return false;
    return true;
  };

  const walk = async (dir, out) => {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return out;
    }
    for (const entry of entries) {
      const full = join(dir, entry.name);
      const rel = toRel(full);
      if (entry.isDirectory()) {
        if (entry.name === "node_modules" || SKIP_PATHS.has(rel)) continue;
        await walk(full, out);
      } else if (entry.isFile() && isScanned(rel)) {
        out.push(rel);
      }
    }
    return out;
  };

  const loadExceptions = async () => {
    const list = JSON.parse(await readFile(join(ROOT, EXCEPTIONS_FILE), "utf8"));
    if (!Array.isArray(list)) throw new Error(EXCEPTIONS_FILE + " must be an array");
    for (const item of list) {
      if (typeof item.file !== "string" || typeof item.reason !== "string") {
        throw new Error(EXCEPTIONS_FILE + ": each entry needs string file and reason");
      }
    }
    return list;
  };

  // Strips wrappers such as (x), x as T and x satisfies T.
  const unwrap = (node) => {
    let n = node;
    while (
      n.kind === ts.SyntaxKind.ParenthesizedExpression ||
      n.kind === ts.SyntaxKind.AsExpression ||
      n.kind === ts.SyntaxKind.SatisfiesExpression ||
      n.kind === ts.SyntaxKind.TypeAssertionExpression
    ) {
      n = n.expression;
    }
    return n;
  };
  const isFunctionValue = (node) => {
    const n = unwrap(node);
    return ts.isArrowFunction(n) || ts.isFunctionExpression(n);
  };

  const topLevelNames = (sf) => {
    const names = [];
    for (const st of sf.statements) {
      if (ts.isFunctionDeclaration(st)) {
        if (st.body) names.push(st.name ? st.name.text : "default");
      } else if (ts.isClassDeclaration(st)) {
        names.push(st.name ? st.name.text : "default");
      } else if (ts.isVariableStatement(st)) {
        for (const decl of st.declarationList.declarations) {
          if (decl.initializer && isFunctionValue(decl.initializer)) {
            names.push(ts.isIdentifier(decl.name) ? decl.name.text : "(destructured)");
          }
        }
      } else if (ts.isExportAssignment(st) && isFunctionValue(st.expression)) {
        names.push("default");
      }
    }
    return names;
  };

  const exceptions = await loadExceptions();
  const skipped = new Set(exceptions.map((e) => e.file));
  const files = [];
  for (const dir of SCAN_DIRS) await walk(join(ROOT, dir), files);
  files.sort();

  const offenders = [];
  let checked = 0;
  let skippedCount = 0;
  for (const rel of files) {
    if (skipped.has(rel)) {
      skippedCount++;
      continue;
    }
    checked++;
    const text = await readFile(join(ROOT, rel), "utf8");
    const kind = rel.endsWith(".tsx")
      ? ts.ScriptKind.TSX
      : rel.endsWith(".mjs")
        ? ts.ScriptKind.JS
        : ts.ScriptKind.TS;
    const sf = ts.createSourceFile(rel, text, ts.ScriptTarget.Latest, true, kind);
    const names = topLevelNames(sf);
    if (names.length > 1) offenders.push({ rel, names });
  }

  const stale = exceptions.filter((e) => !files.includes(e.file)).map((e) => e.file);
  if (stale.length > 0) console.log("Note: exception entries not found in scan: " + stale.join(", "));
  console.log(`Scanned ${files.length} files: checked ${checked}, skipped ${skippedCount} by exception.`);

  if (offenders.length > 0) {
    console.log(`\nFAIL: ${offenders.length} file(s) declare more than one top-level function:`);
    for (const o of offenders) console.log(`  ${o.rel} (${o.names.length}): ${o.names.join(", ")}`);
    process.exitCode = 1;
  } else {
    console.log("\nOK: every checked file declares at most one top-level function.");
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(2);
});

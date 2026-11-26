#!/usr/bin/env node
// Counts lines of code (not blank, not comment-only) in source files and
// fails if any file is over the 450-line limit.
import { readdir, readFile, stat } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const LIMIT = 450;
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SCAN_DIRS = ["src", "prisma", "scripts", "tests"];
const EXTENSIONS = new Set([".ts", ".tsx", ".js", ".mjs", ".cjs", ".css"]);
const SKIP_DIRS = new Set(["node_modules", ".next", "generated"]);
const SKIP_PATHS = ["prisma/migrations"];

async function walk(dir, out) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return out; // directory does not exist yet
  }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    const rel = relative(ROOT, full).split(sep).join("/");
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || SKIP_PATHS.includes(rel)) continue;
      await walk(full, out);
    } else if (entry.isFile()) {
      const dot = entry.name.lastIndexOf(".");
      if (dot >= 0 && EXTENSIONS.has(entry.name.slice(dot))) out.push(full);
    }
  }
  return out;
}

// Returns the number of lines that contain code (anything other than
// whitespace or comment text). Handles // and block comments, and skips
// comment markers that appear inside string or template literals.
function countCodeLines(text, isCss) {
  let state = "code"; // "code" | "line" | "block" | "str"
  let quote = "";
  let count = 0;
  for (const line of text.split("\n")) {
    let hasCode = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      const n = line[i + 1];
      if (state === "block") {
        if (c === "*" && n === "/") {
          state = "code";
          i++;
        }
        continue;
      }
      if (state === "line") continue;
      if (state === "str") {
        hasCode = true;
        if (c === "\\") i++;
        else if (c === quote) state = "code";
        continue;
      }
      if (c === "/" && n === "*") {
        state = "block";
        i++;
        continue;
      }
      if (!isCss && c === "/" && n === "/") {
        state = "line";
        i++;
        continue;
      }
      if (c === " " || c === "\t" || c === "\r") continue;
      hasCode = true;
      if (c === '"' || c === "'" || c === "`") {
        state = "str";
        quote = c;
      }
    }
    // Single-quoted and double-quoted strings cannot span lines.
    if (state === "line") state = "code";
    if (state === "str" && quote !== "`") state = "code";
    if (hasCode) count++;
  }
  return count;
}

const files = [];
for (const dir of SCAN_DIRS) await walk(join(ROOT, dir), files);

const results = [];
for (const file of files) {
  const text = await readFile(file, "utf8");
  const loc = countCodeLines(text, file.endsWith(".css"));
  results.push({ path: relative(ROOT, file).split(sep).join("/"), loc });
}
results.sort((a, b) => b.loc - a.loc || a.path.localeCompare(b.path));

console.log("Largest files (lines of code):");
for (const r of results.slice(0, 10)) {
  console.log(`  ${String(r.loc).padStart(5)}  ${r.path}`);
}

const offenders = results.filter((r) => r.loc > LIMIT);
if (offenders.length > 0) {
  console.log(`\nFAIL: ${offenders.length} file(s) over ${LIMIT} lines of code:`);
  for (const r of offenders) console.log(`  ${r.loc}  ${r.path}`);
  process.exit(1);
}
console.log("\nOK: no file over 450 lines of code");

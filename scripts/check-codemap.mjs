#!/usr/bin/env node
// Checks the code map (docs/CODEMAP.md plus every file in docs/codemap/) against
// the files in git, tracked or untracked-but-not-ignored. A map line has the form
//   path — what it does (one short sentence)
// Reports (a) in-scope files with no line, (b) files with more than one line,
// (c) lines that point to a missing file, (d) lines with no description.
// Exits 1 on any problem.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT_CONFIG = /\.config\.(m|c)?[jt]s$|^tsconfig.*\.json$|^package\.json$|^\.env\.example$|^\.gitignore$|^README\.md$|^next-env\.d\.ts$/;
const MAP_LINE = /^(\S+) — (.*)$/;

function main() {
  const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

  const inScope = (rel) => {
    if (rel.startsWith("src/")) return !rel.startsWith("src/generated/");
    if (rel.startsWith("prisma/")) return !rel.startsWith("prisma/migrations/");
    if (rel.startsWith("scripts/") || rel.startsWith("tests/") || rel.startsWith("docs/")) return true;
    if (!rel.includes("/")) return ROOT_CONFIG.test(rel);
    return false;
  };

  const git = (args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).split("\0").filter(Boolean);
  const files = new Set([...git(["ls-files", "-z"]), ...git(["ls-files", "-z", "--others", "--exclude-standard"])]);
  // A file deleted from disk but still tracked is not a file to map.
  const scope = [...files].filter((f) => inScope(f) && existsSync(join(ROOT, f))).sort();

  const mapFiles = ["docs/CODEMAP.md"];
  const dir = join(ROOT, "docs/codemap");
  if (existsSync(dir)) {
    for (const name of readdirSync(dir).sort()) if (name.endsWith(".md")) mapFiles.push("docs/codemap/" + name);
  }

  const lines = new Map(); // path -> list of "map file:line"
  const noDescription = [];
  for (const mapFile of mapFiles) {
    const rows = readFileSync(join(ROOT, mapFile), "utf8").split("\n");
    rows.forEach((row, i) => {
      const m = MAP_LINE.exec(row);
      if (!m) return;
      const where = mapFile + ":" + (i + 1);
      if (!lines.has(m[1])) lines.set(m[1], []);
      lines.get(m[1]).push(where);
      if (m[2].trim() === "") noDescription.push(m[1] + "  (" + where + ")");
    });
  }

  const missingFromMap = scope.filter((f) => !lines.has(f));
  const duplicated = [...lines].filter(([, w]) => w.length > 1);
  const missingOnDisk = [...lines.keys()].filter((p) => !existsSync(join(ROOT, p))).sort();

  console.log("Code map files: " + mapFiles.join(", "));
  console.log("Files in scope (tracked plus untracked): " + scope.length);
  console.log("Map lines: " + lines.size);

  console.log("\n(a) Files missing from the code map: " + missingFromMap.length);
  for (const f of missingFromMap) console.log("  " + f);

  console.log("\n(b) Files with more than one map line: " + duplicated.length);
  for (const [p, w] of duplicated) console.log("  " + p + "  (" + w.join("; ") + ")");

  console.log("\n(c) Map lines that point to a missing file: " + missingOnDisk.length);
  for (const p of missingOnDisk) console.log("  " + p + "  (" + lines.get(p).join("; ") + ")");

  console.log("\n(d) Map lines with no description: " + noDescription.length);
  for (const p of noDescription) console.log("  " + p);

  const problems = missingFromMap.length + duplicated.length + missingOnDisk.length + noDescription.length;
  if (problems > 0) {
    console.log("\nFAIL: " + problems + " problem(s).");
    process.exitCode = 1;
  } else {
    console.log("\nOK: code map matches the files.");
  }
}

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(2);
}

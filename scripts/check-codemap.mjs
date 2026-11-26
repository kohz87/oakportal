#!/usr/bin/env node
// Checks the code maps (docs/CODEMAP.md and docs/CODEMAP-server.md) against
// the tracked files in git. Reports (a) tracked files that no map mentions and
// (b) map paths that do not exist. Exits 1 on any problem.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT_CONFIG = /\.config\.(m|c)?[jt]s$|^tsconfig.*\.json$|^package\.json$|^\.env\.example$|^\.gitignore$|^README\.md$|^next-env\.d\.ts$/;
const MAPS = ["docs/CODEMAP.md", "docs/CODEMAP-server.md"];
const PREFIXES = ["src/", "prisma/", "scripts/", "tests/", "docs/"];
const KNOWN_EXT = /\.(ts|tsx|mts|cts|mjs|cjs|js|jsx|json|css|md|prisma|toml|ico|sql|png|html|yml|yaml)$/;
// Matches runs of path characters, allowing (group) segments such as (auth).
const TOKEN = /[A-Za-z0-9_.\-\[\]@+/]+(?:\([A-Za-z0-9_.\-\[\]@+/]*\)[A-Za-z0-9_.\-\[\]@+/]*)*/g;

function main() {
  const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

  const inScope = (rel) => {
    if (rel.startsWith("src/")) return !rel.startsWith("src/generated/");
    if (rel.startsWith("prisma/")) return !rel.startsWith("prisma/migrations/");
    if (rel.startsWith("scripts/") || rel.startsWith("tests/") || rel.startsWith("docs/")) return true;
    if (!rel.includes("/")) return ROOT_CONFIG.test(rel);
    return false;
  };

  const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, encoding: "utf8" })
    .split("\0")
    .filter(Boolean);
  const scope = tracked.filter(inScope).sort();
  const rootNames = new Set(tracked.filter((f) => !f.includes("/")));

  // Map each referenced path to the map file(s) that mention it.
  const refs = new Map(); // path -> Set of source labels
  const addRef = (path, label) => {
    if (!refs.has(path)) refs.set(path, new Set());
    refs.get(path).add(label);
  };
  let tableRows = 0;
  let bareRefs = 0;

  for (const mapFile of MAPS) {
    const label = mapFile.split("/").pop();
    const lines = readFileSync(join(ROOT, mapFile), "utf8").split("\n");
    for (const line of lines) {
      // Staff placeholder table: a row whose first cell starts with "/" covers
      // src/app/(staff)<path>/page.tsx.
      const row = /^\|\s*(\/[^|]*?)\s*\|/.exec(line);
      if (row) {
        tableRows++;
        const expanded = posix.normalize("src/app/(staff)/" + row[1] + "/page.tsx");
        addRef(expanded, label + " (staff table row " + row[1] + ")");
        continue;
      }
      for (const raw of line.match(TOKEN) ?? []) {
        const token = raw.replace(/^\[+/, "").replace(/[\].,:;]+$/, "");
        if (token.includes("/")) {
          const pathLike =
            (KNOWN_EXT.test(token) && token.includes("/")) ||
            PREFIXES.some((p) => token.startsWith(p));
          if (pathLike) addRef(token, label);
        } else if (rootNames.has(token)) {
          bareRefs++;
          addRef(token, label);
        }
      }
    }
  }

  // (a) tracked files no map mentions
  const missingFromMap = scope.filter((f) => !refs.has(f));

  // (b) map paths that do not exist
  const missingOnDisk = [...refs.keys()]
    .filter((p) => p.includes("/") && !existsSync(join(ROOT, p)))
    .sort();

  console.log("Code maps: " + MAPS.join(", "));
  console.log("Tracked files in scope: " + scope.length);
  console.log("Unique paths referenced by maps: " + refs.size + " (table rows: " + tableRows + ", bare root names: " + bareRefs + ")");

  console.log("\n(a) Tracked files missing from the code map: " + missingFromMap.length);
  for (const f of missingFromMap) console.log("  " + f);

  console.log("\n(b) Code-map paths that do not exist: " + missingOnDisk.length);
  for (const p of missingOnDisk) {
    console.log("  " + p + "  (in " + [...refs.get(p)].join("; ") + ")");
  }

  const problems = missingFromMap.length + missingOnDisk.length;
  if (problems > 0) {
    console.log("\nFAIL: " + problems + " problem(s).");
    process.exitCode = 1;
  } else {
    console.log("\nOK: code maps match tracked files.");
  }
}

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(2);
}

#!/usr/bin/env node
// Fails when a source file cannot be reached from anything that runs, or is reached only by its own tests.
// Roots: the Next.js route and layout files, middleware, instrumentation, server.mjs, the config files, prisma/,
// and every script whose path is written down anywhere except the code map (package.json, the CI file, a doc,
// or the script's own "Usage:" line).
// An import edge is any import, export-from or dynamic import, and any string that names a tracked source file
// (a relative path, an src/ or scripts/ path, or the file name of a plain .mjs/.js worker).
// Reports (a) dead files, reached from nowhere, (b) test-only files, reached only from tests, and
// (c) stale lines in scripts/reachable-allowlist.json. Each allowlist line has a "path" (a file, or a folder ending
// in "/") and a "reason". Exits 1 on any problem.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

function main() {
  const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const git = (args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).split("\0").filter(Boolean);
  const read = (f) => readFileSync(join(ROOT, f), "utf8");
  const listed = new Set([...git(["ls-files", "-z"]), ...git(["ls-files", "-z", "--others", "--exclude-standard"])]);
  const all = [...listed].filter((f) => existsSync(join(ROOT, f)));
  const files = all.filter((f) => /\.(ts|tsx|mjs|js)$/.test(f) && !f.endsWith(".d.ts") && !f.startsWith("src/generated/") && !f.startsWith("prisma/migrations/"));
  const set = new Set(files);
  const byName = new Map();
  for (const f of files) byName.set(f.split("/").pop(), [...(byName.get(f.split("/").pop()) ?? []), f]);

  const cfg = ts.parseJsonConfigFileContent(ts.readConfigFile(join(ROOT, "tsconfig.json"), ts.sys.readFile).config, ts.sys, ROOT);
  const opts = { ...cfg.options, allowJs: true };
  const host = ts.createCompilerHost(opts);
  const resolveSpec = (spec, from) => {
    const hit = ts.resolveModuleName(spec, join(ROOT, from), opts, host).resolvedModule;
    if (hit && !hit.isExternalLibraryImport) {
      const rel = relative(ROOT, hit.resolvedFileName);
      if (set.has(rel)) return rel;
    }
    if (!spec.startsWith(".")) return null;
    const base = resolve(ROOT, dirname(from), spec);
    for (const ext of ["", ".ts", ".tsx", ".mjs", ".js", "/index.ts", "/index.tsx"]) {
      const rel = relative(ROOT, base + ext);
      if (set.has(rel)) return rel;
    }
    return null;
  };

  const edges = new Map();
  for (const f of files) {
    const src = read(f);
    const out = new Set();
    for (const imp of ts.preProcessFile(src, true, true).importedFiles) {
      const r = resolveSpec(imp.fileName, f);
      if (r) out.add(r);
    }
    for (const m of src.matchAll(/["'`]((?:\.{1,2}\/|src\/|scripts\/|@\/)[^"'`\s]+\.(?:ts|tsx|mjs|js))["'`]/g)) {
      const p = m[1].startsWith("@/") ? "src/" + m[1].slice(2) : m[1];
      const r = p.startsWith(".") ? resolveSpec(p, f) : set.has(p) ? p : null;
      if (r) out.add(r);
    }
    for (const m of src.matchAll(/["'`]([\w.-]+\.(?:mjs|js))["'`]/g)) {
      const same = byName.get(m[1]) ?? [];
      if (same.length === 1) out.add(same[0]);
    }
    edges.set(f, out);
  }

  const isTest = (f) => /\.test\.tsx?$/.test(f) || f.startsWith("tests/");
  const nextFile = /^src\/app\/(.*\/)?(page|layout|route|loading|error|not-found|template|default|global-error|opengraph-image|twitter-image|icon|apple-icon|manifest|robots|sitemap|forbidden|unauthorized)\.(tsx?|jsx?)$/;
  const configs = new Set(["src/middleware.ts", "src/instrumentation.ts", "src/instrumentation-client.ts", "server.mjs", "next.config.ts", "prisma.config.ts", "eslint.config.mjs", "vitest.config.mts"]);
  const appRoots = files.filter((f) => nextFile.test(f) || configs.has(f) || f.startsWith("prisma/") || f === "tests/setup.ts");
  const texts = all.filter((f) => /\.(md|yml|json|ts|tsx|mjs)$/.test(f) && !f.endsWith("package-lock.json") && !f.startsWith("docs/codemap/") && f !== "docs/CODEMAP.md");
  const refText = texts.map(read).join("\n");
  const scriptRoots = files.filter((f) => f.startsWith("scripts/") && refText.includes(f));

  const walk = (roots) => {
    const seen = new Set(roots);
    const stack = [...roots];
    while (stack.length) for (const n of edges.get(stack.pop()) ?? []) if (!seen.has(n)) { seen.add(n); stack.push(n); }
    return seen;
  };
  const live = walk([...appRoots.filter((f) => !isTest(f)), ...scriptRoots]);
  const withTests = walk([...appRoots, ...scriptRoots, ...files.filter(isTest)]);

  const allow = JSON.parse(read("scripts/reachable-allowlist.json"));
  const allowed = (f) => allow.some((a) => (a.path.endsWith("/") ? f.startsWith(a.path) : f === a.path));
  const problems = [];
  const flagged = [];
  for (const f of files) {
    if (isTest(f) || f.startsWith("tests/") || live.has(f)) continue;
    const kind = !f.startsWith("src/") && !f.startsWith("scripts/") ? null : withTests.has(f) ? "only tests use it" : "nothing uses it";
    if (!kind || (f.startsWith("scripts/") && kind === "only tests use it")) continue;
    flagged.push(f);
    if (!allowed(f)) problems.push(f + ": " + kind);
  }
  for (const a of allow) {
    if (typeof a.reason !== "string" || a.reason.trim() === "") problems.push(a.path + ": allowlist line has no reason");
    else if (!flagged.some((f) => (a.path.endsWith("/") ? f.startsWith(a.path) : f === a.path))) problems.push(a.path + ": stale allowlist line (the file is gone or is now used)");
  }
  if (problems.length) {
    console.error("check-reachable: " + problems.length + " problem(s)\n" + problems.sort().join("\n"));
    process.exit(1);
  }
  console.log("check-reachable: ok (" + files.length + " files, " + allow.length + " allowlist lines)");
}

main();

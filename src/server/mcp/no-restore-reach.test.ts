import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
// Any path with "restor" or "purge" in it: the restore engine (lib/backup/restore), the bin purge job, and every service that restores
// or purges a record. A broad word match catches a future module that is named differently from today's.
const FORBIDDEN = /restor|purge/i;
// Modules whose names match but that only mark or read restore state and cannot restore anything.
const ALLOWED = new Set([
  "lib/db/is-restore-writer.ts",
  "lib/db/restore-writer-store.ts",
  "lib/db/restore-marker-constants.ts",
  "server/vault/financial/restore-masked-id-numbers.ts",
]);
const flagged = (rel: string) => FORBIDDEN.test(rel) && !ALLOWED.has(rel);
const IMPORT_FROM = /(?:import|export)\s[^;]*?from\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g;

// Resolves an import specifier to a file under src, or null for a package. Restores are manual-only, so the walk follows every
// local import (type-only ones too: a path that merely appears is already a smell).
function resolveImport(from: string, spec: string): string | null {
  const base = spec.startsWith("@/") ? join(SRC, spec.slice(2)) : spec.startsWith(".") ? resolve(dirname(from), spec) : null;
  if (!base) return null;
  for (const candidate of [base + ".ts", base + ".tsx", join(base, "index.ts"), base]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

// Every file reachable from the entry through local imports.
function reach(entry: string): Set<string> {
  const seen = new Set<string>();
  const queue = [entry];
  while (queue.length) {
    const file = queue.pop() as string;
    if (seen.has(file)) continue;
    seen.add(file);
    const text = readFileSync(file, "utf8");
    for (const m of text.matchAll(IMPORT_FROM)) {
      const next = resolveImport(file, m[1] ?? m[2]);
      if (next) queue.push(next);
    }
  }
  return seen;
}

const ENTRIES = [
  ["the MCP tool registry", join(SRC, "server/mcp/tools/registry.ts")],
  ["the intake applier registry", join(SRC, "server/intake/appliers/applier-registry.ts")],
] as const;

describe("no restore or purge reachable by an agent", () => {
  // The two walks read a few thousand files, about 3 s each on a quiet machine. They run once, here, so the cases below only
  // assert, and the hook has its own generous limit: a busy machine must slow this test down, never make it time out.
  const reached = new Map<string, Set<string>>();
  beforeAll(() => {
    for (const [, entry] of ENTRIES) reached.set(entry, reach(entry));
  }, 30_000);

  it.each(ENTRIES)("%s reaches no restore or purge module", (_label, entry) => {
    const files = reached.get(entry) as Set<string>;
    expect(files.size).toBeGreaterThan(20);
    const bad = [...files].map((f) => f.slice(SRC.length + 1)).filter(flagged);
    expect(bad).toEqual([]);
  });

  it("the pattern does match what it is meant to catch", () => {
    for (const rel of [
      "server/backups/restore-workspace-backup.ts",
      "server/recycle-bin/purge-item.ts",
      "lib/backup/restore/execute-restore.ts",
      "lib/backup/restore/run-restore-transaction.ts",
      "lib/db/run-as-restore-writer.ts",
      "lib/jobs/jobs/bin-purge.ts",
    ]) {
      expect(flagged(rel), rel).toBe(true);
    }
    expect(flagged("lib/db/is-restore-writer.ts")).toBe(false);
  });
});

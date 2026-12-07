import { readdirSync } from "node:fs";
import { join } from "node:path";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { firstUnsafeMigration, SAFE_TO_CROSS } from "./safe-migrations";

// Bug (9f953280, 4fd65778): the restore safe list could name a migration that does not exist (a typo makes it unsafe forever or
// lets a wrong one through), and the gap check could skip an unsafe migration.
const applied = readdirSync(join(process.cwd(), "prisma", "migrations"), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();

describe("safe migrations list", () => {
  it("names only migrations that exist, once each", () => {
    for (const name of SAFE_TO_CROSS) expect(applied).toContain(name);
    expect(new Set(SAFE_TO_CROSS).size).toBe(SAFE_TO_CROSS.length);
  });

  it("returns the first unsafe migration after the backup, up to and including the current one, or null", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: applied.length - 1 }), fc.integer({ min: 0, max: applied.length - 1 }), (i, j) => {
        const [from, to] = [Math.min(i, j), Math.max(i, j)];
        const result = firstUnsafeMigration(applied, applied[from]!, applied[to]!);
        const expected = applied.slice(from + 1, to + 1).find((name) => !SAFE_TO_CROSS.includes(name)) ?? null;
        expect(result).toBe(expected);
        expect(firstUnsafeMigration([...applied].reverse(), applied[from]!, applied[to]!)).toBe(expected);
      }),
      { numRuns: 200 },
    );
  });
});

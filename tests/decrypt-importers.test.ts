import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

// Only these modules may import the ID-number decryptor. Each one is a reviewed reveal, intake or generation path.
const ALLOWED = [
  "server/contacts/reveal-id-number.ts",
  "server/intake/read-id-number-value.ts",
  "server/forms/public/decrypt-stored-slot.ts",
  "server/forms/public/merge-stored-id-answers.ts",
  "server/generation/id-numbers/load-full-id-numbers.ts",
];

const ROOT = join(__dirname, "..", "src");

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(entry) && !/\.test\.tsx?$/.test(entry)) out.push(full);
  }
  return out;
}

describe("decryptIdNumber importers", () => {
  it("are only the allowed modules", () => {
    const importers = walk(ROOT)
      .filter((file) => /from\s+["'][^"']*decrypt-id-number["']/.test(readFileSync(file, "utf8")))
      .map((file) => relative(ROOT, file).split(sep).join("/"))
      .filter((file) => !file.endsWith("crypto/id-number/decrypt-id-number.ts"));
    expect(importers.sort()).toEqual([...ALLOWED].sort());
  });
});

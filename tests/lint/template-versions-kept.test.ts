import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isAppSource } from "./is-app-source";
import { listSourceFiles } from "./list-source-files";

// Invariant: every write that makes a template or a standard clause, or raises its version, keeps that version in the same transaction.
// A write that does neither is listed with its reason, and must not touch the version.
const NO_NEW_VERSION: Record<string, string> = {
  "src/server/recycle-bin/restore-template.ts": "only takes the template out of the bin",
  "src/server/recycle-bin/restore-partial.ts": "only takes the partial out of the bin",
  "src/server/templates/archive-template.ts": "only puts the template in the bin",
  "src/server/templates/archive-partial.ts": "only puts the partial in the bin",
  "src/server/templates/ensure-unsupported-tags.ts": "notes what an unchanged Word file holds",
};
const WRITERS = [
  { model: /\.documentTemplate\s*\.(create|update|upsert)/, keeps: "writeTemplateVersion(" },
  { model: /\.templatePartial\s*\.(create|update|upsert)/, keeps: "writePartialVersion(" },
];

describe("every version of a template and a standard clause is kept", () => {
  const files = listSourceFiles(process.cwd(), "src", isAppSource).map((path) => ({ path, text: readFileSync(path, "utf8") }));

  it("each file that writes one also keeps its version, or is on the reasoned list", () => {
    const found = WRITERS.flatMap(({ model, keeps }) => files.filter((file) => model.test(file.text)).map((file) => ({ ...file, keeps })));
    expect(found.length).toBeGreaterThanOrEqual(12);
    expect(found.filter((file) => !file.text.includes(file.keeps) && !Object.hasOwn(NO_NEW_VERSION, file.path)).map((file) => file.path)).toEqual([]);
    for (const path of Object.keys(NO_NEW_VERSION)) {
      const file = found.find((item) => item.path === path);
      expect(file, path).toBeDefined();
      expect(/\bversion\s*:/.test(file!.text), path).toBe(false);
    }
  });
});

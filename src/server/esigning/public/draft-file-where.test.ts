import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DRAFT_FILE_WHERE } from "./draft-file-where";

// Clean-up removes a file only when nothing refers to it, so a new relation on StoredFile must be added to the list.
describe("DRAFT_FILE_WHERE", () => {
  it("rules out every relation of StoredFile, apart from the value rows its callers judge", () => {
    const schema = readdirSync("prisma/schema")
      .map((file) => readFileSync("prisma/schema/" + file, "utf8"))
      .join("\n");
    const model = /\nmodel StoredFile \{([\s\S]*?)\n\}/.exec(schema)?.[1] ?? "";
    const relations = [...model.matchAll(/^\s+(\w+)\s+\w+\[\]/gm)].map((match) => match[1]);
    expect(relations.length).toBeGreaterThan(10);
    for (const relation of relations) {
      if (relation === "esigningSignatureValues") continue;
      expect(Object.keys(DRAFT_FILE_WHERE), relation).toContain(relation);
    }
  });
});

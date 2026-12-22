import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isAppSource } from "./is-app-source";
import { listSourceFiles } from "./list-source-files";

// Invariant: every write that changes what a generated document says keeps the version it makes, in the same transaction. A write that
// changes something else is listed with its reason, and must not touch the text.
const SAME_TEXT: Record<string, string> = {
  "src/server/agreements/create-agreement-draft.ts": "retires a letter that was never made",
  "src/server/agreements/revert-letter-to-draft.ts": "only opens the letter again",
  "src/server/generation/archive-generated-document.ts": "only the status",
  "src/server/generation/delete-generated-document.ts": "only puts the document in the bin",
  "src/server/generation/ensure-generated-pdf.ts": "stores the PDF of an older finalised document that had none",
  "src/server/generation/read-generated-docx.ts": "keeps the Word file made for a download",
  "src/server/generation/rename-generated-document.ts": "only the name",
  "src/server/generation/start-generation-batch.ts": "starts an empty draft; making it keeps the first version",
  "src/server/generation/unarchive-generated-document.ts": "only the status",
  "src/server/generation/unlock-generated-document.ts": "only the status",
  "src/server/recycle-bin/restore-generated-document.ts": "only takes the document out of the bin",
};
const WRITES = /\.generatedDocument\s*\.(create|update|upsert)/;
const WRITES_TEXT = /\b(content: (?!"")|contentJson:|liveState:)/;

describe("every version of a generated document is kept", () => {
  const found = listSourceFiles(process.cwd(), "src", isAppSource).map((path) => ({ path, text: readFileSync(path, "utf8") })).filter((file) => WRITES.test(file.text));

  it("each file that writes one also keeps its version, or is on the reasoned list", () => {
    expect(found.length).toBeGreaterThanOrEqual(17);
    expect(found.filter((file) => !file.text.includes("keepDocumentVersion(") && !Object.hasOwn(SAME_TEXT, file.path)).map((file) => file.path)).toEqual([]);
    for (const path of Object.keys(SAME_TEXT)) {
      const file = found.find((item) => item.path === path);
      expect(file, path).toBeDefined();
      expect(WRITES_TEXT.test(file!.text), path).toBe(false);
    }
  });
});

import { describe, expect, it } from "vitest";
import { isWordDocument } from "./is-word-document";

describe("isWordDocument", () => {
  it("is true for a record that holds an oakDoc Word file", () => {
    expect(isWordDocument({ id: "d1", contentJson: { oakDoc: { fileName: "ZZ UX TEST.docx" } }, metadata: {} })).toBe(true);
  });

  it("is true for an imported Word record with its engine and a generated asset", () => {
    const metadata = {
      oakDocGenerated: {
        storageKey: "generated/ws1/d1/word.docx",
        sha256: "00",
        size: 1,
      },
    };
    expect(isWordDocument({ id: "d1", contentJson: { documentEngine: "OAKDOC" }, metadata })).toBe(false);
  });

  it("is false for plain HTML text", () => {
    expect(isWordDocument({ id: "d1", contentJson: null, metadata: {} })).toBe(false);
    expect(isWordDocument({ id: "d1", contentJson: { type: "doc" }, metadata: {} })).toBe(false);
  });
});

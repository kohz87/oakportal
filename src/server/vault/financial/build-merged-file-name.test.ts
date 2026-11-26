import { describe, expect, it } from "vitest";
import { buildMergedFileName } from "./build-merged-file-name";

describe("buildMergedFileName", () => {
  it("uses the first file's name without its extension", () => {
    expect(buildMergedFileName("Harbourline invoice.pdf")).toBe("Harbourline invoice merged.pdf");
  });

  it("removes characters a file name cannot hold and falls back when nothing is left", () => {
    expect(buildMergedFileName("a/b:c.png")).toBe("a_b_c merged.pdf");
    expect(buildMergedFileName(".pdf")).toBe("Document merged.pdf");
  });
});

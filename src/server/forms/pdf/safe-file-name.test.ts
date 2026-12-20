import { describe, expect, it } from "vitest";
import { safeFileName } from "./safe-file-name";

describe("safeFileName", () => {
  it("removes characters that are unsafe in file names and keeps a valid extension", () => {
    expect(safeFileName('Harbourline: "Q1" / report?', ".pdf", "file")).toBe("Harbourline: Q1 report.pdf");
  });

  it("falls back when the stem is empty", () => {
    expect(safeFileName("   ", ".pdf", "Fallback stem")).toBe("Fallback stem.pdf");
    expect(safeFileName("", "", "")).toBe("file");
  });

  it("drops an extension that is not a dot and short lower-case letters or digits", () => {
    expect(safeFileName("notes", ".PDF", "file")).toBe("notes");
    expect(safeFileName("notes", "pdf", "file")).toBe("notes");
  });

  it("caps the stem at 180 characters", () => {
    expect(safeFileName("a".repeat(300), ".pdf", "file")).toHaveLength(180 + ".pdf".length);
  });
});

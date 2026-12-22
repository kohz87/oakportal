import { describe, expect, it } from "vitest";
import { safeFileName } from "./safe-file-name";

describe("safeFileName", () => {
  it("removes characters that are unsafe in file names and keeps a valid extension", () => {
    expect(safeFileName('Harbourline: "Q1" / report?', ".pdf", "file")).toBe("Harbourline Q1 report.pdf");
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

  it("never lets a colon, a text-direction mark or another unsafe character through, whatever is typed", () => {
    const marks = [0x061c, 0x200e, 0x200f, 0x202a, 0x202b, 0x202c, 0x202d, 0x202e, 0x2066, 0x2067, 0x2068, 0x2069];
    const pool = [..."abc 1.-_:<>\"/\\|?*", "\u0000", "\u001f", "\u007f", ...marks.map((code) => String.fromCharCode(code))];
    const unsafe = new RegExp('[:<>"/\\\\|?*\\u0000-\\u001F\\u007F\\u061C\\u200E\\u200F\\u202A-\\u202E\\u2066-\\u2069]');
    let seed = 7;
    const next = (below: number) => {
      seed = (seed * 48271) % 2147483647;
      return seed % below;
    };
    const text = () => Array.from({ length: next(30) }, () => pool[next(pool.length)]!).join("");
    for (let run = 0; run < 2000; run++) {
      const name = safeFileName(text(), ".pdf", text());
      expect(name).not.toMatch(unsafe);
      expect(name.endsWith(".pdf")).toBe(true);
    }
  });
});

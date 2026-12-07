import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { contentDisposition } from "./content-disposition";

// Bug (162ce5ce): a non-Latin file name (Chinese, curly quotes) made the Content-Disposition header invalid and broke downloads.
const piece = fc.oneof(
  fc.string({ unit: "grapheme-ascii", maxLength: 6 }),
  fc.constantFrom("\u{2019}", "\u{2013}", "\u{9ad8}\u{7ea7}", "\u{0b95}", "\u{e9}", '"', "\\", "\r\n", ";", "'", "(", "*", "%", " "),
);
const fileName = fc.array(piece, { maxLength: 8 }).map((parts) => parts.join(""));

describe("contentDisposition", () => {
  it("is always a valid header with a printable-ASCII fallback and no quote or line break inside it", () => {
    fc.assert(
      fc.property(fc.constantFrom("inline" as const, "attachment" as const), fileName, (kind, name) => {
        const header = contentDisposition(kind, name);
        expect(() => new Headers({ "Content-Disposition": header })).not.toThrow();
        const match = /^(inline|attachment); filename="([^"]*)"; filename\*=UTF-8''([A-Za-z0-9%._~!-]*)$/.exec(header);
        expect(match).not.toBeNull();
        expect(match![2]).toMatch(/^[\x20-\x7e]+$/);
        expect(match![2]).not.toContain("\\");
      }),
      { numRuns: 300 },
    );
  });

  it("carries the exact name in the UTF-8 form", () => {
    fc.assert(fc.property(fileName, (name) => {
 expect(decodeURIComponent(contentDisposition("attachment", name).split("UTF-8''")[1] ?? "")).toBe(name);
 }), { numRuns: 300 });
  });
});

import { describe, expect, it } from "vitest";
import { shortenFileName } from "./shorten-file-name";

describe("shortenFileName", () => {
  it("leaves a short name as it is", () => {
    expect(shortenFileName("Deed.pdf")).toBe("Deed.pdf");
  });

  it("keeps the start and the end of a long name, within the limit", () => {
    const name = "Shareholders agreement between the founders and the investors 2026.pdf";
    const short = shortenFileName(name);
    expect(short).toHaveLength(40);
    expect(short.startsWith(name.slice(0, 21))).toBe(true);
    expect(short.endsWith(name.slice(-18))).toBe(true);
  });

  it("keeps two names that differ only at the end different", () => {
    const a = shortenFileName("Board resolution for the annual general meeting 2025.pdf");
    const b = shortenFileName("Board resolution for the annual general meeting 2026.pdf");
    expect(a).not.toBe(b);
    expect(a.endsWith("2025.pdf")).toBe(true);
    expect(b.endsWith("2026.pdf")).toBe(true);
  });
});

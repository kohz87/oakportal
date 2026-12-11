import { describe, expect, it } from "vitest";
import { safeBackHref } from "./safe-back-href";

describe("safeBackHref", () => {
  it("keeps a path inside the portal", () => {
    expect(safeBackHref("/esigning/abc", "/home")).toBe("/esigning/abc");
    expect(safeBackHref(["/forms", "/other"], "/home")).toBe("/forms");
  });

  it("falls back for another site, a protocol-relative address and a backslash", () => {
    expect(safeBackHref("https://evil.example", "/home")).toBe("/home");
    expect(safeBackHref("//evil.example", "/home")).toBe("/home");
    expect(safeBackHref("/\\evil.example", "/home")).toBe("/home");
    expect(safeBackHref(undefined, "/home")).toBe("/home");
  });

  it("falls back when a tab or newline could hide a second slash", () => {
    expect(safeBackHref("/\t/evil.example", "/home")).toBe("/home");
    expect(safeBackHref("/\n/evil.example", "/home")).toBe("/home");
    expect(safeBackHref("/\r/evil.example", "/home")).toBe("/home");
  });
});

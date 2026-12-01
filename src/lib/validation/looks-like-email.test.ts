import { describe, expect, it } from "vitest";
import { looksLikeEmail } from "./looks-like-email";

describe("looksLikeEmail", () => {
  it("accepts an ordinary address, with spaces around it", () => {
    expect(looksLikeEmail("meiling.tan@example.com")).toBe(true);
    expect(looksLikeEmail("  a@b.sg ")).toBe(true);
  });
  it("rejects text that is not an address", () => {
    for (const bad of ["not-an-email", "a@b", "@example.com", "a b@example.com", "a@@example.com", ""]) expect(looksLikeEmail(bad)).toBe(false);
  });
});

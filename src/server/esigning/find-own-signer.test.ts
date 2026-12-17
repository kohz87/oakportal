import { describe, expect, it } from "vitest";
import { findOwnSigner } from "./find-own-signer";

// Made-up ZZ UX TEST rows, all on @example.test addresses.
const row = (id: string, email: string | null, extra: Partial<{ type: string; removedAt: Date | null }> = {}) => ({
  id,
  type: "SIGNER",
  email,
  removedAt: null,
  ...extra,
});

describe("findOwnSigner", () => {
  it("finds the signer whose email matches, ignoring case and spaces", () => {
    const rows = [row("a", "other@example.test"), row("b", "  ZZ.Mei@Example.Test ")];
    expect(findOwnSigner(rows, "zz.mei@example.test")?.id).toBe("b");
  });

  it("ignores a copy (CC) row with the same address", () => {
    const rows = [row("cc", "zz.mei@example.test", { type: "CC" }), row("s", "zz.mei@example.test")];
    expect(findOwnSigner(rows, "zz.mei@example.test")?.id).toBe("s");
  });

  it("ignores a removed row", () => {
    const rows = [row("gone", "zz.mei@example.test", { removedAt: new Date("2026-01-01T00:00:00Z") })];
    expect(findOwnSigner(rows, "zz.mei@example.test")).toBeNull();
  });

  it("ignores a row with no email", () => {
    expect(findOwnSigner([row("n", null)], "zz.mei@example.test")).toBeNull();
  });

  it("gives null when two signer rows match, so the hand-off is never ambiguous", () => {
    const rows = [row("a", "zz.mei@example.test"), row("b", "ZZ.MEI@example.test")];
    expect(findOwnSigner(rows, "zz.mei@example.test")).toBeNull();
  });

  it("gives null for a blank input", () => {
    expect(findOwnSigner([row("a", "")], "   ")).toBeNull();
  });
});

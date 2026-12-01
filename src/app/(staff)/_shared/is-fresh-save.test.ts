import { describe, expect, it } from "vitest";
import { isFreshSave } from "./is-fresh-save";

describe("isFreshSave", () => {
  const start = { ok: true };
  it("ignores the result a form started with, even when that is already ok", () => {
    expect(isFreshSave(start, start)).toBe(false);
  });
  it("counts a successful result from a save made on the page", () => {
    expect(isFreshSave(start, { ok: true })).toBe(true);
    expect(isFreshSave(null, { ok: true })).toBe(true);
  });
  it("does not count failures or nothing", () => {
    expect(isFreshSave(null, { ok: false })).toBe(false);
    expect(isFreshSave(null, null)).toBe(false);
    expect(isFreshSave(null, undefined)).toBe(false);
  });
});

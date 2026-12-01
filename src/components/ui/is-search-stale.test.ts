import { describe, expect, it } from "vitest";
import { isSearchStale } from "./is-search-stale";

describe("isSearchStale", () => {
  it("is stale while typed text differs from the address", () => {
    expect(isSearchStale("acm", "", false)).toBe(true);
  });
  it("is stale while the answer is loading, even when the text matches", () => {
    expect(isSearchStale("acme", "acme", true)).toBe(true);
  });
  it("is current once the address holds what was typed, ignoring spaces at the ends", () => {
    expect(isSearchStale("acme ", "acme", false)).toBe(false);
    expect(isSearchStale("", "", false)).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { companySavedViewsKey } from "./company-saved-views-key";
import { readCompanySavedViews } from "./read-company-saved-views";
import { writeCompanySavedViews } from "./write-company-saved-views";

function memory() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}

describe("company saved views", () => {
  it("keys the list by workspace and person", () => {
    expect(companySavedViewsKey("w1", "u1")).toBe("oakportal.companies.views.w1.u1");
  });

  it("round-trips a view", () => {
    const storage = memory();
    const view = { name: "Mine, active", q: "kopi", stage: "ACTIVE" as const, mine: true };
    writeCompanySavedViews("k", [view], storage);
    expect(readCompanySavedViews("k", storage)).toEqual([view]);
  });

  it("drops unreadable entries and bad json", () => {
    const storage = memory();
    storage.setItem("k", JSON.stringify([{ name: "", q: "", stage: null, mine: false }, { name: "Ok", q: "", stage: null, mine: false }]));
    expect(readCompanySavedViews("k", storage)).toEqual([{ name: "Ok", q: "", stage: null, mine: false }]);
    storage.setItem("k", "{not json");
    expect(readCompanySavedViews("k", storage)).toEqual([]);
  });
});

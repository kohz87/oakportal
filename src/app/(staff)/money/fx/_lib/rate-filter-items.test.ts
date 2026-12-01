import { describe, expect, it } from "vitest";
import { rateFilterItems } from "./rate-filter-items";

const none = { q: "", view: "all" as const, currency: "", source: "ALL" as const, from: "", to: "", rangeMessage: null };

describe("rateFilterItems", () => {
  it("has no chips when nothing is filtered", () => {
    expect(rateFilterItems(none)).toEqual([]);
  });
  it("labels each filter in plain words and links to the list without it", () => {
    const items = rateFilterItems({ q: "", view: "all", currency: "USD", source: "MAS_DAILY", from: "2026-12-01", to: "2027-01-15", rangeMessage: null });
    expect(items.map((item) => item.label)).toEqual(["Currency: USD", "Source: MAS daily", "From 1 Dec 2026", "To 15 Jan 2027"]);
    expect(items[0]!.href).toBe("/money/fx?source=MAS_DAILY&from=2026-12-01&to=2027-01-15");
    expect(items[3]!.href).toBe("/money/fx?currency=USD&source=MAS_DAILY&from=2026-12-01");
  });
});

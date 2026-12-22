import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { historyHref } from "./history-href";
import { readHistoryView } from "./read-history-view";

const numbers = fc.uniqueArray(fc.integer({ min: 1, max: 60 }), { minLength: 1, maxLength: 50 }).map((list) => list.sort((a, b) => b - a));
const text = fc.oneof(fc.integer({ min: -2, max: 70 }).map(String), fc.constantFrom("", "x", "1.5", "99999999999", "__proto__"), fc.constant(undefined));

describe("readHistoryView", () => {
  it("opens on the last change: the version before the current one, against the current one", () => {
    expect(readHistoryView([5, 4, 2], 5, {})).toEqual({ selected: 4, compared: 5, page: 1, show: "compare" });
    expect(readHistoryView([1], 1, {})).toEqual({ selected: 1, compared: 1, page: 1, show: "compare" });
    expect(readHistoryView([], 1, {})).toBeNull();
  });

  it("opens the list page that holds the chosen version", () => {
    const list = Array.from({ length: 50 }, (_, index) => 50 - index);
    expect(readHistoryView(list, 50, { version: "3" })?.page).toBe(3);
    expect(readHistoryView(list, 50, { version: "3", page: "1" })?.page).toBe(1);
  });

  it("only ever shows versions that are there, whatever the address says, and its own link reads back the same", () => {
    fc.assert(
      fc.property(numbers, fc.integer({ min: 1, max: 60 }), text, text, text, (list, current, version, compared, page) => {
        const view = readHistoryView(list, current, { version, with: compared, page })!;
        expect(list).toContain(view.selected);
        expect(list).toContain(view.compared);
        expect(readHistoryView(list, current, Object.fromEntries(new URL(historyHref("https://zz.example/history", view)).searchParams))).toEqual(view);
      }),
    );
  });
});

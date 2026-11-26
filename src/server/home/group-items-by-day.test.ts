import { describe, expect, it } from "vitest";
import { groupItemsByDay } from "./group-items-by-day";
import type { HomeItem } from "./home-item";

function item(id: string, dayKey: string | null): HomeItem {
  return {
    id,
    source: "week-task",
    title: id,
    context: "",
    href: "/",
    tone: "blue",
    companyId: null,
    companyName: null,
    dayKey,
    pill: null,
    scoreDrafted: false,
  };
}

describe("groupItemsByDay", () => {
  it("groups rows by day, earliest day first, with a weekday label", () => {
    const groups = groupItemsByDay([item("late", "2026-11-27"), item("first", "2026-11-25"), item("second", "2026-11-25")]);
    expect(groups.map((group) => group.dayKey)).toEqual(["2026-11-25", "2026-11-27"]);
    expect(groups[0]?.label).toBe("Wed 25 Nov 2026");
    expect(groups[0]?.items.map((row) => row.id)).toEqual(["first", "second"]);
  });

  it("leaves out rows with no day", () => {
    expect(groupItemsByDay([item("none", null)])).toEqual([]);
  });
});

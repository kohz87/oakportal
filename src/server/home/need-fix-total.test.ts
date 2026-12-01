import { describe, expect, it } from "vitest";
import type { HomeItem } from "./home-item";
import { needFixTotal } from "./need-fix-total";

const item = (source: HomeItem["source"]): HomeItem => ({
  id: "i", source, title: "t", context: "c", href: "/", tone: "red", companyId: null, companyName: null, dayKey: null, pill: null, scoreDrafted: false,
});

describe("needFixTotal", () => {
  it("adds the Start here item when it is itself a fix", () => {
    expect(needFixTotal(3, item("overdue-deadline"))).toBe(4);
    expect(needFixTotal(0, item("coverage-error"))).toBe(1);
  });

  it("does not count a Start here item that is not a fix", () => {
    expect(needFixTotal(3, item("pending-approval"))).toBe(3);
    expect(needFixTotal(3, null)).toBe(3);
  });
});

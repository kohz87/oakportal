import { describe, expect, it } from "vitest";
import type { HomeItem, HomeSource } from "./home-item";
import { pickStartHere } from "./pick-start-here";
import { rankStartHere } from "./rank-start-here";

function item(id: string, source: HomeSource, dayKey: string | null): HomeItem {
  return {
    id,
    source,
    title: id,
    context: "",
    href: "/",
    tone: "red",
    companyId: null,
    companyName: null,
    dayKey,
    pill: null,
    scoreDrafted: false,
  };
}

describe("rankStartHere", () => {
  it("puts the sources in Start here order", () => {
    const ranked = rankStartHere([
      item("request", "overdue-request", "2026-11-01"),
      item("billing", "coverage-error", "2026-11-01"),
      item("approval", "pending-approval", "2026-11-01"),
      item("envelope", "attention-envelope", "2026-11-01"),
      item("task", "overdue-task", "2026-11-01"),
      item("deadline", "overdue-deadline", "2026-11-01"),
    ]);
    expect(ranked.map((row) => row.id)).toEqual(["deadline", "task", "envelope", "approval", "billing", "request"]);
  });

  it("puts the oldest day first within a source, and no day last", () => {
    const ranked = rankStartHere([
      item("newer", "overdue-deadline", "2026-11-20"),
      item("none", "overdue-deadline", null),
      item("older", "overdue-deadline", "2026-10-01"),
    ]);
    expect(ranked.map((row) => row.id)).toEqual(["older", "newer", "none"]);
  });

  it("breaks ties on source and day by id", () => {
    const ranked = rankStartHere([item("b", "pending-approval", null), item("a", "pending-approval", null)]);
    expect(ranked.map((row) => row.id)).toEqual(["a", "b"]);
  });

  it("puts sources outside the Start here order last", () => {
    const ranked = rankStartHere([item("coverage", "coverage", "2026-01-01"), item("deadline", "overdue-deadline", "2026-11-01")]);
    expect(ranked.map((row) => row.id)).toEqual(["deadline", "coverage"]);
  });

  it("does not change its input", () => {
    const input = [item("b", "overdue-task", "2026-11-02"), item("a", "overdue-deadline", "2026-11-03")];
    const before = input.map((row) => row.id);
    rankStartHere(input);
    expect(input.map((row) => row.id)).toEqual(before);
  });
});

describe("pickStartHere", () => {
  it("returns null when there is nothing urgent", () => {
    expect(pickStartHere([])).toBeNull();
  });

  it("returns the most urgent candidate", () => {
    expect(pickStartHere([item("task", "overdue-task", "2026-11-02"), item("deadline", "overdue-deadline", "2026-11-03")])?.id).toBe("deadline");
  });
});

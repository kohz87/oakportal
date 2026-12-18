import { describe, expect, it } from "vitest";
import { fitWrappedTable } from "./fit-wrapped-table";

// The Share capital card: short values, so the estimate (120px a text column, 88px a number) says far more than the table needs.
const columns = [
  { key: "shareClass", label: "Class", px: 120, keep: true },
  { key: "shares", label: "Shares", px: 88 },
  { key: "par", label: "Par value", px: 88 },
  { key: "total", label: "Total value", px: 88 },
  { key: "paid", label: "Paid up", px: 120 },
  { key: "effective", label: "Effective", px: 120 },
];
const fit = (over: Partial<Parameters<typeof fitWrappedTable>[0]>) => fitWrappedTable({ width: 345, measured: 345, columns, showAll: false, step: 0, ...over });

describe("fitWrappedTable", () => {
  it("shows every column when the measured table fits, whatever the estimate says", () => {
    expect(fit({})).toMatchObject({ hidden: [], labels: [], tight: false, next: 0, over: false });
  });
  it("draws the table tight before it hides anything", () => {
    expect(fit({ measured: 430 })).toMatchObject({ hidden: [], next: 1 });
    expect(fit({ step: 1 })).toMatchObject({ hidden: [], tight: true, next: 1 });
  });
  it("hides one column at a time, from the right, while it is still too wide", () => {
    expect(fit({ step: 1, measured: 360 })).toMatchObject({ next: 2 });
    expect(fit({ step: 3 })).toMatchObject({ hidden: ["effective", "paid"], labels: ["Paid up", "Effective"], next: 3 });
  });
  it("stops when nothing else may go, and scrolls", () => {
    expect(fit({ step: 6, measured: 500 })).toMatchObject({ next: 6, over: true });
  });
  it("shows all on request, and forgets it once they fit", () => {
    expect(fit({ step: 3, showAll: true, measured: 400 })).toMatchObject({ hidden: [], showAll: true, next: 3, over: true });
    expect(fit({ step: 3, showAll: true, width: 800, measured: 800 })).toMatchObject({ showAll: false });
  });
});

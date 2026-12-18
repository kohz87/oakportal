import { describe, expect, it } from "vitest";
import { fitTable } from "./fit-table";

const columns = [
  { key: "name", label: "Name", px: 200, keep: true },
  { key: "owner", label: "Owner", px: 100 },
  { key: "year", label: "Year", px: 100 },
];
// The Billing list's kept columns (tick box, timing, company, amount, status) with the row actions: 624px.
const billing = ["select", "timing", "company", "amount", "status"].map((key, i) => ({ key, label: key, px: [56, 120, 120, 104, 120][i], keep: true }));
const fit = (over: Partial<Parameters<typeof fitTable>[0]>) => fitTable({ width: 0, columns, extraPx: 0, showAll: false, measured: 0, ...over });

describe("fitTable", () => {
  it("hides nothing before the box is measured", () => {
    expect(fit({})).toMatchObject({ hidden: [], labels: [], over: false, need: 400 });
  });
  it("hides columns once the width is known, and names them", () => {
    expect(fit({ width: 300, measured: 300 })).toMatchObject({ hidden: ["year"], labels: ["Year"], need: 300, over: false });
  });
  it("shows every column on request, and scrolls", () => {
    expect(fit({ width: 300, measured: 300, showAll: true })).toMatchObject({ hidden: [], labels: ["Year"], showAll: true, need: 400, stretch: true, over: true });
  });
  it("forgets Show all once everything fits", () => {
    expect(fit({ width: 500, measured: 500, showAll: true })).toMatchObject({ showAll: false, labels: [], over: false });
  });
  it("scrolls when the drawn table is wider than the box", () => {
    expect(fit({ width: 500, measured: 520 })).toMatchObject({ over: true, stretch: false });
  });
  it("does not scroll a table that fits though the estimate is a few px over (Billing at 768)", () => {
    expect(fit({ columns: billing, extraPx: 104, width: 616, measured: 616 })).toMatchObject({ hidden: [], need: 624, stretch: false, over: false });
  });
  it("keeps the estimated width when nothing can be hidden and the box is far too narrow", () => {
    expect(fit({ columns: billing, extraPx: 104, width: 500, measured: 500 })).toMatchObject({ stretch: true, over: true });
  });
  it("hides a column the person just ticked only after the others", () => {
    expect(fit({ width: 300, justAdded: ["year"] }).hidden).toEqual(["owner"]);
  });
});

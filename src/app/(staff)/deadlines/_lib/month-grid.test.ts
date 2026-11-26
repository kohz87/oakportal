import { describe, expect, it } from "vitest";
import { monthGrid } from "./month-grid";

describe("monthGrid", () => {
  it("starts January 2024 on Monday, the first column", () => {
    const cells = monthGrid("2024-01");
    expect(cells[0]).toEqual({ day: "2024-01-01" });
    expect(cells.filter(Boolean)).toHaveLength(31);
  });

  it("pads June 2024 so the 1st falls on Saturday", () => {
    const cells = monthGrid("2024-06");
    expect(cells.slice(0, 5)).toEqual([null, null, null, null, null]);
    expect(cells[5]).toEqual({ day: "2024-06-01" });
    expect(cells.length % 7).toBe(0);
  });
});

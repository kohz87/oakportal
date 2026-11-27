import { describe, expect, it } from "vitest";
import { defaultWindow } from "./default-window";
import { monthBounds } from "./month-bounds";
import { monthKeysIn } from "./month-keys-in";
import { monthLabel } from "./month-label";

describe("deadline window", () => {
  it("covers the month of today and the month after it", () => {
    expect(defaultWindow("2026-11-27")).toEqual({ from: "2026-11-01", to: "2026-12-31" });
    expect(defaultWindow("2026-12-05")).toEqual({ from: "2026-12-01", to: "2027-01-31" });
  });

  it("gives the first and last day of a month, including leap February", () => {
    expect(monthBounds("2026-11")).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(monthBounds("2024-02")).toEqual({ from: "2024-02-01", to: "2024-02-29" });
  });

  it("lists the months across a year boundary", () => {
    expect(monthKeysIn({ from: "2026-11-01", to: "2027-01-31" })).toEqual(["2026-11", "2026-12", "2027-01"]);
  });

  it("labels a month", () => {
    expect(monthLabel("2026-11")).toBe("November 2026");
  });
});

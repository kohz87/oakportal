import { describe, expect, it } from "vitest";
import { shiftMonth } from "./shift-month";

describe("shiftMonth", () => {
  it("moves within a year", () => {
    expect(shiftMonth("2026-12", -1)).toBe("2026-11");
    expect(shiftMonth("2026-03", 1)).toBe("2026-04");
  });

  it("crosses the year end in both directions", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(shiftMonth("2026-05", 12)).toBe("2027-05");
  });
});

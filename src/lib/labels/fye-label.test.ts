import { describe, expect, it } from "vitest";
import { fyeLabel } from "./fye-label";

describe("fyeLabel", () => {
  it("formats day and month", () => {
    expect(fyeLabel(31, 12)).toBe("31 Dec");
    expect(fyeLabel(5, 3)).toBe("5 Mar");
  });
  it("returns null when a part is missing", () => {
    expect(fyeLabel(null, 12)).toBeNull();
    expect(fyeLabel(31, null)).toBeNull();
  });
  it("returns null when the month is out of range", () => {
    expect(fyeLabel(1, 0)).toBeNull();
    expect(fyeLabel(1, 13)).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { dateRangeMessage } from "./date-range-message";

describe("dateRangeMessage", () => {
  it("accepts an ordered range, a single day and a half-open range", () => {
    expect(dateRangeMessage("2026-01-01", "2026-12-31")).toBeNull();
    expect(dateRangeMessage("2026-05-05", "2026-05-05")).toBeNull();
    expect(dateRangeMessage("2026-05-05", "")).toBeNull();
    expect(dateRangeMessage(undefined, "2026-05-05")).toBeNull();
  });
  it("refuses a To before the From, in plain words", () => {
    expect(dateRangeMessage("2027-12-31", "2026-01-01")).toBe("The To date can't be before the From date.");
  });
});

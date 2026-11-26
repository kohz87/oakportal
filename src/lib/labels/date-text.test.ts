import { describe, expect, it } from "vitest";
import { dateText } from "./date-text";

describe("dateText", () => {
  it("formats a Date and an ISO string as day month year", () => {
    expect(dateText(new Date("2026-11-25T04:00:00Z"))).toBe("25 Nov 2026");
    expect(dateText("2013-11-27")).toBe("27 Nov 2013");
  });
  it("says Not set for a missing date", () => {
    expect(dateText(null)).toBe("Not set");
    expect(dateText(undefined)).toBe("Not set");
  });
});

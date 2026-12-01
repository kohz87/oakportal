import { describe, expect, it } from "vitest";
import { friendlyDates } from "./friendly-dates";

describe("friendlyDates", () => {
  it("writes a day as 30 Apr 2025", () => {
    expect(friendlyDates("Due on 2025-04-30.")).toBe("Due on 30 Apr 2025.");
    expect(friendlyDates("From 2026-12-01 to 2027-01-15")).toBe("From 1 Dec 2026 to 15 Jan 2027");
  });
  it("puts a space between a letter and the date it was stuck to", () => {
    expect(friendlyDates("FY2025-04-30 accounts")).toBe("FY 30 Apr 2025 accounts");
  });
  it("leaves things that are not dates alone", () => {
    expect(friendlyDates("Code 2025-13-45 and 12025-04-301")).toBe("Code 2025-13-45 and 12025-04-301");
    expect(friendlyDates("No dates here")).toBe("No dates here");
    expect(friendlyDates("Stamp 2025-04-30T10:00:00Z")).toBe("Stamp 2025-04-30T10:00:00Z");
  });
});

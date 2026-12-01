import { describe, expect, it } from "vitest";
import { futureDateMessage } from "./future-date-message";

const now = new Date("2026-12-01T04:00:00Z");

describe("futureDateMessage", () => {
  it("warns about a day after today (Singapore)", () => {
    expect(futureDateMessage("2027-03-15", now)).toMatch(/not come yet/);
    expect(futureDateMessage("2026-12-02", now)).toMatch(/not come yet/);
  });
  it("says nothing for today, the past, blank or unreadable text", () => {
    expect(futureDateMessage("2026-12-01", now)).toBeNull();
    expect(futureDateMessage("2019-01-01", now)).toBeNull();
    expect(futureDateMessage("", now)).toBeNull();
    expect(futureDateMessage("soon", now)).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { calendarChipTone } from "./calendar-chip-tone";

const item = { id: "d", ruleCode: "SG_ECI", ruleName: "ECI", companyName: "Kopi Lane Holdings", status: "OPEN", unconfirmed: false };

describe("calendarChipTone", () => {
  it("tones by status and date", () => {
    expect(calendarChipTone({ ...item, status: "COMPLETED" }, "2026-11-01", "2026-11-27")).toBe("filed");
    expect(calendarChipTone(item, "2026-11-01", "2026-11-27")).toBe("overdue");
    expect(calendarChipTone(item, "2026-12-01", "2026-11-27")).toBe("pending");
    expect(calendarChipTone({ ...item, unconfirmed: true }, "2026-12-01", "2026-11-27")).toBe("tbc");
    expect(calendarChipTone({ ...item, unconfirmed: true }, "2026-11-01", "2026-11-27")).toBe("overdue");
  });
});

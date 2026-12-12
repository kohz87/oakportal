import { describe, expect, it } from "vitest";
import { reminderText } from "./reminder-text";

describe("reminderText", () => {
  it("reads as one sentence with both kinds, either alone, or Off", () => {
    expect(reminderText(2, 5, 3, true)).toBe("Every 2 days, up to 5, and once 3 days before expiry");
    expect(reminderText(1, null, null, true)).toBe("Every 1 day");
    expect(reminderText(null, null, 1, true)).toBe("Once 1 day before expiry");
    expect(reminderText(null, null, 3, false)).toBe("Off");
  });
});

import { describe, expect, it } from "vitest";
import { nextReminderAt } from "./next-reminder-at";

describe("nextReminderAt", () => {
  it("adds whole days", () => {
    const from = new Date("2026-11-27T02:00:00Z");
    expect(nextReminderAt(from, 3).toISOString()).toBe("2026-11-30T02:00:00.000Z");
  });
});

import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { HOUR_MS } from "@/lib/time/ms-constants";
import { REMINDER_GAP_MS, nextReminderAt } from "./next-reminder-at";

describe("nextReminderAt", () => {
  const now = new Date("2026-12-12T02:00:00Z");

  it("is null when the signer was never reminded", () => {
    expect(nextReminderAt(null, now)).toBeNull();
  });

  it("is the last reminder plus an hour when that was 59 minutes ago", () => {
    const last = new Date(now.getTime() - (HOUR_MS - 60 * 1000));
    expect(nextReminderAt(last, now)).toEqual(new Date(last.getTime() + REMINDER_GAP_MS));
  });

  it("is null when the last reminder was exactly an hour ago", () => {
    expect(nextReminderAt(new Date(now.getTime() - HOUR_MS), now)).toBeNull();
  });

  it("is null when the last reminder was two hours ago", () => {
    expect(nextReminderAt(new Date(now.getTime() - 2 * HOUR_MS), now)).toBeNull();
  });

  it("is null or strictly after now and equal to last plus the gap, for any last reminder", () => {
    fc.assert(
      fc.property(fc.integer({ min: -3 * HOUR_MS, max: 3 * HOUR_MS }), (offsetMs) => {
        const last = new Date(now.getTime() + offsetMs);
        const next = nextReminderAt(last, now);
        if (next === null) {
          expect(last.getTime() + REMINDER_GAP_MS).toBeLessThanOrEqual(now.getTime());
        } else {
          expect(next.getTime()).toBeGreaterThan(now.getTime());
          expect(next.getTime()).toBe(last.getTime() + REMINDER_GAP_MS);
        }
      }),
    );
  });
});

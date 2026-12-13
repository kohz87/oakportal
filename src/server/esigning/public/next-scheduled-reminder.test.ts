import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { DAY_MS, HOUR_MS } from "@/lib/time/ms-constants";
import { type DueReminderInput, dueReminderKind } from "./due-reminder-kind";
import { nextScheduledReminder } from "./next-scheduled-reminder";

const now = new Date("2026-12-12T05:00:00Z");

function input(overrides: Partial<DueReminderInput> = {}): DueReminderInput {
  return {
    now,
    lastReminderAt: null,
    updatedAt: now,
    frequencyDays: 3,
    maxCount: null,
    regularCount: 0,
    expiresAt: null,
    warningDays: null,
    expirySent: false,
    ...overrides,
  };
}

describe("nextScheduledReminder", () => {
  it("is the first 10:00 Singapore run after the interval has passed", () => {
    expect(nextScheduledReminder(input())).toEqual(new Date("2026-12-16T02:00:00Z"));
  });

  it("is the run inside the expiry window when only the reminder before expiry is on", () => {
    const expiresAt = new Date("2026-12-22T05:00:00Z");
    expect(nextScheduledReminder(input({ frequencyDays: null, warningDays: 2, expiresAt }))).toEqual(new Date("2026-12-21T02:00:00Z"));
  });

  it("is null with both reminders off, with the limit reached, or when no run is left before expiry", () => {
    expect(nextScheduledReminder(input({ frequencyDays: null }))).toBeNull();
    expect(nextScheduledReminder(input({ maxCount: 2, regularCount: 2 }))).toBeNull();
    expect(nextScheduledReminder(input({ updatedAt: new Date(now.getTime() - 9 * DAY_MS), expiresAt: new Date("2026-12-13T01:00:00Z") }))).toBeNull();
  });

  it("names the first run the job itself would act on, never an earlier or a later one", () => {
    fc.assert(
      fc.property(
        fc.record({
          frequencyDays: fc.option(fc.integer({ min: 1, max: 30 }), { nil: null }),
          warningDays: fc.option(fc.integer({ min: 1, max: 7 }), { nil: null }),
          expiresHours: fc.option(fc.integer({ min: -24, max: 60 * 24 }), { nil: null }),
          lastHours: fc.option(fc.integer({ min: 0, max: 40 * 24 }), { nil: null }),
          updatedHours: fc.integer({ min: 0, max: 40 * 24 }),
          regularCount: fc.integer({ min: 0, max: 4 }),
          maxCount: fc.option(fc.integer({ min: 1, max: 4 }), { nil: null }),
          expirySent: fc.boolean(),
        }),
        (c) => {
          const given = input({
            ...c,
            updatedAt: new Date(now.getTime() - c.updatedHours * HOUR_MS),
            lastReminderAt: c.lastHours === null ? null : new Date(now.getTime() - c.lastHours * HOUR_MS),
            expiresAt: c.expiresHours === null ? null : new Date(now.getTime() + c.expiresHours * HOUR_MS),
          });
          const next = nextScheduledReminder(given);
          for (let run = Date.parse("2026-12-13T02:00:00Z"), i = 0; i < 70; run += DAY_MS, i++) {
            if (next !== null && run >= next.getTime()) break;
            expect(dueReminderKind({ ...given, now: new Date(run) })).toBeNull();
          }
          if (next !== null) expect(dueReminderKind({ ...given, now: next })).not.toBeNull();
        },
      ),
    );
  });
});

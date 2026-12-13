import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { DAY_MS, HOUR_MS } from "@/lib/time/ms-constants";
import { type DueReminderInput, dueReminderKind } from "./due-reminder-kind";

const now = new Date("2026-12-12T02:00:00Z");

function input(overrides: Partial<DueReminderInput> = {}): DueReminderInput {
  return {
    now,
    lastReminderAt: null,
    updatedAt: new Date(now.getTime() - 5 * DAY_MS),
    frequencyDays: 3,
    maxCount: 3,
    regularCount: 0,
    expiresAt: new Date(now.getTime() + 10 * DAY_MS),
    warningDays: 2,
    expirySent: false,
    ...overrides,
  };
}

describe("dueReminderKind", () => {
  it("is regular for a signer whose cadence has passed", () => {
    expect(dueReminderKind(input())).toBe("regular");
  });

  it("is expiry when exactly 2 days remain, and replaces the regular one due", () => {
    expect(dueReminderKind(input({ expiresAt: new Date(now.getTime() + 2 * DAY_MS) }))).toBe("expiry");
  });

  it("is regular when just over 2 days remain", () => {
    expect(dueReminderKind(input({ expiresAt: new Date(now.getTime() + 2 * DAY_MS + 1) }))).toBe("regular");
  });

  it("is expiry past the cap with 1 day left, and null with 10 days left", () => {
    expect(dueReminderKind(input({ regularCount: 3, expiresAt: new Date(now.getTime() + DAY_MS) }))).toBe("expiry");
    expect(dueReminderKind(input({ regularCount: 3 }))).toBeNull();
  });

  it("is expiry before the cadence is reached", () => {
    expect(dueReminderKind(input({ updatedAt: new Date(now.getTime() - HOUR_MS), expiresAt: new Date(now.getTime() + DAY_MS) }))).toBe("expiry");
  });

  it("is regular once the expiry reminder has been sent, and null past the cap", () => {
    expect(dueReminderKind(input({ expirySent: true, expiresAt: new Date(now.getTime() + DAY_MS) }))).toBe("regular");
    expect(dueReminderKind(input({ expirySent: true, regularCount: 3, expiresAt: new Date(now.getTime() + DAY_MS) }))).toBeNull();
  });

  it("is regular when the warning switch is off, or there is no expiry", () => {
    expect(dueReminderKind(input({ warningDays: null, expiresAt: new Date(now.getTime() + DAY_MS) }))).toBe("regular");
    expect(dueReminderKind(input({ expiresAt: null }))).toBe("regular");
  });

  it("is null when regular reminders are off and the expiry is not near", () => {
    expect(dueReminderKind(input({ frequencyDays: null }))).toBeNull();
  });

  it("is expiry near the expiry with regular reminders off: the two work on their own", () => {
    expect(dueReminderKind(input({ frequencyDays: null, expiresAt: new Date(now.getTime() + DAY_MS) }))).toBe("expiry");
  });

  it("is null when the signer was reminded 30 minutes ago", () => {
    expect(dueReminderKind(input({ lastReminderAt: new Date(now.getTime() - 30 * 60 * 1000), expiresAt: new Date(now.getTime() + DAY_MS) }))).toBeNull();
  });

  it("is null when the link has expired", () => {
    expect(dueReminderKind(input({ expiresAt: now }))).toBeNull();
  });

  it("only says expiry when a warning is due, once, outside the hour and before expiry", () => {
    fc.assert(
      fc.property(
        fc.record({
          expiresOffsetMs: fc.integer({ min: -3 * DAY_MS, max: 5 * DAY_MS }),
          lastOffsetMs: fc.option(fc.integer({ min: -3 * DAY_MS, max: 0 }), { nil: null }),
          warningDays: fc.option(fc.integer({ min: 0, max: 5 }), { nil: null }),
          expirySent: fc.boolean(),
          regularCount: fc.integer({ min: 0, max: 5 }),
        }),
        (c) => {
          const expiresAt = new Date(now.getTime() + c.expiresOffsetMs);
          const lastReminderAt = c.lastOffsetMs === null ? null : new Date(now.getTime() + c.lastOffsetMs);
          const kind = dueReminderKind(input({ expiresAt, lastReminderAt, warningDays: c.warningDays, expirySent: c.expirySent, regularCount: c.regularCount }));
          if (kind !== "expiry") return;
          expect(c.expirySent).toBe(false);
          expect(c.warningDays).not.toBeNull();
          const left = expiresAt.getTime() - now.getTime();
          expect(left).toBeGreaterThan(0);
          expect(left).toBeLessThanOrEqual(c.warningDays! * DAY_MS);
          if (lastReminderAt) expect(now.getTime() - lastReminderAt.getTime()).toBeGreaterThanOrEqual(HOUR_MS);
        },
      ),
    );
  });
});

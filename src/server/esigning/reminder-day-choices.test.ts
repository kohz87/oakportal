import { describe, expect, it } from "vitest";
import { REMIND_BEFORE_DAYS, REMIND_EVERY_DAYS } from "./reminder-day-choices";
import { setEnvelopeScheduleSchema } from "./set-envelope-schedule-schema";

describe("reminder day choices", () => {
  it("lists the days for Remind every and Remind before expiry", () => {
    expect([...REMIND_EVERY_DAYS]).toEqual([2, 3, 5, 7, 14]);
    expect([...REMIND_BEFORE_DAYS]).toEqual([1, 2, 3, 5, 7]);
  });

  it("the schedule schema accepts every Remind every choice and the older 1, but not 4", () => {
    for (const days of [...REMIND_EVERY_DAYS, 1]) {
      expect(setEnvelopeScheduleSchema.safeParse({ envelopeId: "e", reminderEveryDays: days }).success).toBe(true);
    }
    expect(setEnvelopeScheduleSchema.safeParse({ envelopeId: "e", reminderEveryDays: 4 }).success).toBe(false);
  });

  it("the schedule schema accepts every Remind before expiry choice, but not 4", () => {
    for (const days of REMIND_BEFORE_DAYS) {
      expect(setEnvelopeScheduleSchema.safeParse({ envelopeId: "e", remindBeforeDays: days }).success).toBe(true);
    }
    expect(setEnvelopeScheduleSchema.safeParse({ envelopeId: "e", remindBeforeDays: 4 }).success).toBe(false);
  });
});

import { z } from "zod";
import { REMIND_BEFORE_DAYS, REMIND_EVERY_DAYS } from "./reminder-day-choices";

// What staff may change on a sent or in-progress envelope. undefined leaves a setting as it is; null turns a reminder off.
export const setEnvelopeScheduleSchema = z.object({
  envelopeId: z.string().trim().min(1).max(64),
  expiry: z
    .discriminatedUnion("kind", [
      z.object({ kind: z.literal("days"), days: z.union([z.literal(7), z.literal(14), z.literal(30)]) }),
      z.object({ kind: z.literal("date"), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a date.") }),
      z.object({ kind: z.literal("never") }),
    ])
    .optional(),
  // 1 day is no longer offered, but envelopes saved with it keep it.
  reminderEveryDays: z.literal([1, ...REMIND_EVERY_DAYS]).nullable().optional(),
  remindBeforeDays: z.literal([...REMIND_BEFORE_DAYS]).nullable().optional(),
});

export type SetEnvelopeScheduleInput = z.input<typeof setEnvelopeScheduleSchema>;

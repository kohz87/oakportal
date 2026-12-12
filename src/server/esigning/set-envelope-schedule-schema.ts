import { z } from "zod";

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
  reminderEveryDays: z
    .union([z.literal(1), z.literal(2), z.literal(3), z.literal(5), z.literal(7), z.literal(14)])
    .nullable()
    .optional(),
  remindBeforeDays: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(5), z.literal(7)]).nullable().optional(),
});

export type SetEnvelopeScheduleInput = z.input<typeof setEnvelopeScheduleSchema>;

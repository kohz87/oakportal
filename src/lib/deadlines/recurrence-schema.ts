import { z } from "zod";

// Stored rule recurrence (DeadlineRuleVersion.recurrence). A version-controlled JSON shape.
export const recurrenceSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    schemaVersion: z.literal(1),
    kind: z.enum(["MONTHLY", "QUARTERLY", "SEMI_ANNUALLY", "ANNUALLY"]),
    interval: z.number().int().min(1).max(12).optional(),
  }),
  z.strictObject({ schemaVersion: z.literal(1), kind: z.literal("ONE_TIME") }),
  z.strictObject({
    schemaVersion: z.literal(1),
    kind: z.literal("CUSTOM"),
    interval: z.number().int().min(1).max(120),
    unit: z.literal("MONTH"),
  }),
]);

export type RecurrenceDefinition = z.infer<typeof recurrenceSchema>;

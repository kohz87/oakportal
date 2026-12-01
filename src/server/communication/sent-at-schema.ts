import { z } from "zod";

const MOMENT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/;

// When a communication happened. Accepts a Date, or text written "YYYY-MM-DDTHH:mm" (read as Singapore time) or a full
// date-time with its own offset. Any other text is refused, never guessed at, so a typo cannot become a different day.
export const sentAtSchema = z
  .union([
    z.date(),
    z
      .string()
      .trim()
      .regex(MOMENT, { error: "Enter a date like 1 Dec 2026 and a time like 14:05." })
      .transform((text) => new Date(/(Z|[+-]\d{2}:\d{2})$/.test(text) ? text : text + "+08:00")),
  ])
  .refine((value) => !Number.isNaN(value.getTime()), { error: "Enter a date like 1 Dec 2026 and a time like 14:05." });

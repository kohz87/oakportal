import { z } from "zod";
import { SENT_AT_MOMENT, sentAtDate } from "./sent-at-date";
import { sentAtMessage } from "./sent-at-message";

// When a communication happened. Accepts a Date, or text written "YYYY-MM-DDTHH:mm" (read as Singapore time) or a full
// date-time with its own offset. Any other text is refused, never guessed at, so a typo cannot become a different day.
const momentText = z
  .string()
  .trim()
  .refine((text) => SENT_AT_MOMENT.test(text) && !Number.isNaN(sentAtDate(text).getTime()))
  .transform(sentAtDate);

export const sentAtSchema = z
  .union([z.date(), momentText], { error: (issue) => sentAtMessage(issue.input) })
  .refine((value) => !Number.isNaN(value.getTime()), { error: sentAtMessage(undefined) });

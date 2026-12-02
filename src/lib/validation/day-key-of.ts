import { z } from "zod";
import { REAL_DATE_MESSAGE } from "./date-message";

// One message per problem: blank says "Enter the <label>.", a day that is not a real one gives the shared real-date message.
export function dayKeyOf(label: string) {
  return z
    .string()
    .trim()
    .refine((value) => value !== "", { error: "Enter the " + label + ".", abort: true })
    .refine((value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value + "T00:00:00Z")) && new Date(value + "T00:00:00Z").toISOString().startsWith(value), REAL_DATE_MESSAGE);
}

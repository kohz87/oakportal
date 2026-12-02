import { z } from "zod";
import { REAL_DATE_MESSAGE } from "@/lib/validation/date-message";

// A day: left empty it says "Enter the <label>.", a day that does not exist gives the shared real-date message.
export function dayOf(label: string) {
  return z.iso.date({ error: (issue) => (issue.input === undefined || issue.input === null || issue.input === "" ? "Enter the " + label + "." : REAL_DATE_MESSAGE) });
}

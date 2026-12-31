import { z } from "zod";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { REAL_DATE_MESSAGE } from "@/lib/validation/date-message";

const id = z.string().min(1).max(100);
const note = z.string().trim().max(1000).optional();

export const addContactScreeningSchema = z.object({
  contactId: id,
  outcome: z.enum(["CLEAR", "POSSIBLE_MATCH"], { error: "Choose what the check found." }),
  // A check is on record once it was made, so no day that is still to come.
  checkedOn: z.iso.date({ error: REAL_DATE_MESSAGE }).refine((day) => day <= singaporeDayKey(new Date()), "That date has not come yet."),
  note,
});

export const decideContactScreeningSchema = z.object({
  screeningId: id,
  decision: z.enum(["RULED_OUT", "CONFIRMED"], { error: "Choose what you found." }),
  note: z.string().trim().min(1, "Say how you decided.").max(1000),
});

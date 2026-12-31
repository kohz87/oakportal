import { z } from "zod";

export const MOST_NAMES = 10;

const id = z.string().min(1).max(100);

/** The page a check is started from: a company with its people, or one contact. */
export const screeningTargetSchema = z.union([z.strictObject({ companyId: id }), z.strictObject({ contactId: id })]);
export type ScreeningTarget = z.infer<typeof screeningTargetSchema>;

export const startScreeningRunSchema = z.object({
  target: screeningTargetSchema,
  keys: z.array(id).min(1, "Choose at least one name.").max(MOST_NAMES, "Choose up to " + MOST_NAMES + " names at a time."),
  fuzzy: z.boolean(),
});

export const decideCompanyScreeningSchema = z.object({
  checkId: id,
  decision: z.enum(["RULED_OUT", "CONFIRMED"], { error: "Choose what you found." }),
  note: z.string().trim().min(1, "Say how you decided.").max(1000),
});

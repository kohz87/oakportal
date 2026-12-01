import { z } from "zod";

const MAX_BIGINT = BigInt("9223372036854775807");

// A whole number (money in cents, a share count) as a number or a digit string, read as a BigInt. Blank text says missing
// instead of "Enter a whole number.", so a field that goes with another can say what is wanted.
export function wholeNumberSaying(missing: string) {
  return z
    .union([
      z.number().int().nonnegative(),
      z.string().superRefine((text, ctx) => {
        if (text.trim() === "") ctx.addIssue({ code: "custom", message: missing });
        else if (!/^\d{1,19}$/.test(text)) ctx.addIssue({ code: "custom", message: "Enter a whole number." });
      }),
    ])
    .transform((value) => BigInt(value))
    .refine((value) => value <= MAX_BIGINT, "Enter a smaller number (at most 9,223,372,036,854,775,807).");
}

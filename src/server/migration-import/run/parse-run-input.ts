import { z } from "zod";
import { ValidationError } from "@/lib/errors";
import { runInputSchema } from "./run-schemas";

export type RunInput = z.infer<typeof runInputSchema>;

// Validates a preview request. A failure names the field in words only, never echoing the password.
export function parseRunInput(input: unknown): RunInput {
  const parsed = runInputSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Type the password for this backup.", { password: ["Type the password."] });
  return parsed.data;
}

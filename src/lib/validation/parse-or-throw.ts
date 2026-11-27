import { z } from "zod";
import { ValidationError } from "@/lib/errors";
import "./install-zod-messages";
import { summariseFieldErrors } from "./summarise-field-errors";

// Parses input with a zod schema. Failures throw a ValidationError carrying the field messages; its own message is
// those messages in plain words, so a form that shows only the summary line still says what to fix.
export function parseOrThrow<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const field = issue.path.length > 0 ? issue.path.map(String).join(".") : "_form";
    (fieldErrors[field] ??= []).push(issue.message);
  }
  throw new ValidationError(summariseFieldErrors(fieldErrors), fieldErrors);
}

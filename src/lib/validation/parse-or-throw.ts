import { z } from "zod";
import { ValidationError } from "@/lib/errors";
import "./install-zod-messages";
import { summariseFieldErrors } from "./summarise-field-errors";

// Parses input with a zod schema. Failures throw a ValidationError carrying the field messages; its own message is the
// summary line: "3 fields need attention" for two or more wrong fields, or the one wrong field's own message.
export function parseOrThrow<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const field = issue.path.length > 0 ? issue.path.map(String).join(".") : "_form";
    const messages = (fieldErrors[field] ??= []);
    if (!messages.includes(issue.message)) messages.push(issue.message);
  }
  throw new ValidationError(summariseFieldErrors(fieldErrors), fieldErrors);
}

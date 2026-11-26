import type { ZodType } from "zod";
import { ValidationError } from "@/lib/errors";
import { fieldErrorsOf } from "./zod-field-errors";

export function parseInput<T>(schema: ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError("Some fields are invalid", fieldErrorsOf(parsed.error));
  }
  return parsed.data;
}

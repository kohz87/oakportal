import { ValidationError } from "@/lib/errors";
import { MissingDeadlineInputError } from "./missing-deadline-input-error";
import { parseDateOnly } from "./parse-date-only";
import type { DateOnly, EngineContext } from "./types";

// A rule parameter read as a YYYY-MM-DD date.
export function parameterDate(key: string, ctx: EngineContext): DateOnly {
  const value = ctx.parameters[key];
  if (value === undefined || value === null) throw new MissingDeadlineInputError("Parameter " + key + " is required");
  if (typeof value !== "string") throw new ValidationError("Parameter " + key + " must be a date in YYYY-MM-DD form");
  parseDateOnly(value);
  return value;
}

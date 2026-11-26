import { MissingDeadlineInputError } from "./missing-deadline-input-error";
import { alignAnnualLandmark } from "./align-annual-landmark";
import { evaluateMilestone } from "./evaluate-milestone";
import { parseDateOnly } from "./parse-date-only";
import type { DateSource } from "./date-expression-schema";
import type { DateOnly, EngineContext } from "./types";
import { ValidationError } from "@/lib/errors";

// Resolves a date source to a calendar date for the cycle being evaluated.
// Cycle and obligation-period sources are the same window: one cycle is one obligation period.
export function evaluateSource(source: DateSource, ctx: EngineContext): DateOnly {
  switch (source.kind) {
    case "COMPANY_FIELD":
      return companyDate(source.field, ctx);
    case "CYCLE_START":
    case "OBLIGATION_PERIOD_START":
      return ctx.cycle.start;
    case "CYCLE_END":
    case "OBLIGATION_PERIOD_END":
      return ctx.cycle.end;
    case "PARAMETER":
      return parameterDate(source.key, ctx);
    case "MILESTONE":
      return evaluateMilestone(source.key, ctx);
    case "SCHEDULE_ENTRY":
    case "CURRENT_SCHEDULE_ENTRY":
      throw new ValidationError("Schedule-entry sources need schedule entries, which the date engine does not receive yet");
  }
}

function companyDate(field: "financialYearEnd" | "accountsDueDate" | "incorporationDate", ctx: EngineContext): DateOnly {
  if (field === "financialYearEnd") {
    if (!ctx.financialYearEnd) throw new MissingDeadlineInputError("Financial year end is required");
    return alignAnnualLandmark(ctx.financialYearEnd, ctx.cycle.start);
  }
  if (field === "incorporationDate") {
    if (!ctx.incorporationDate) throw new MissingDeadlineInputError("Incorporation date is required");
    return ctx.incorporationDate;
  }
  throw new MissingDeadlineInputError("Accounts due date is not supplied to the date engine");
}

function parameterDate(key: string, ctx: EngineContext): DateOnly {
  const value = ctx.parameters[key];
  if (value === undefined || value === null) throw new MissingDeadlineInputError("Parameter " + key + " is required");
  if (typeof value !== "string") throw new ValidationError("Parameter " + key + " must be a date in YYYY-MM-DD form");
  parseDateOnly(value);
  return value;
}

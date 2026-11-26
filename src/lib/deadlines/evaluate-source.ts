import { companyDate } from "./company-date";
import { evaluateMilestone } from "./evaluate-milestone";
import { parameterDate } from "./parameter-date";
import type { DateSource } from "./date-expression-schema";
import type { DateOnly, EngineContext } from "./types";
import { ValidationError } from "@/lib/errors";

// Resolves a date source to a calendar date for the cycle being evaluated.
// Cycle sources are the cycle window. Obligation-period sources are the obligation period when the engine was
// given one (the cycle is then that period); otherwise they are the cycle window too.
export function evaluateSource(source: DateSource, ctx: EngineContext): DateOnly {
  switch (source.kind) {
    case "COMPANY_FIELD":
      return companyDate(source.field, ctx);
    case "CYCLE_START":
      return ctx.cycle.start;
    case "OBLIGATION_PERIOD_START":
      return ctx.obligationPeriod?.start ?? ctx.cycle.start;
    case "CYCLE_END":
      return ctx.cycle.end;
    case "OBLIGATION_PERIOD_END":
      return ctx.obligationPeriod?.end ?? ctx.cycle.end;
    case "PARAMETER":
      return parameterDate(source.key, ctx);
    case "MILESTONE":
      return evaluateMilestone(source.key, ctx);
    case "SCHEDULE_ENTRY":
    case "CURRENT_SCHEDULE_ENTRY":
      throw new ValidationError("Schedule-entry sources need schedule entries, which the date engine does not receive yet");
  }
}

import { alignAnnualLandmark } from "./align-annual-landmark";
import { MissingDeadlineInputError } from "./missing-deadline-input-error";
import type { DateOnly, EngineContext } from "./types";

// A date held on the company record, for the cycle being evaluated.
export function companyDate(field: "financialYearEnd" | "accountsDueDate" | "incorporationDate", ctx: EngineContext): DateOnly {
  if (field === "financialYearEnd") {
    if (!ctx.financialYearEnd) throw new MissingDeadlineInputError("Financial year end is required");
    // Inside an obligation period the year end is the period end (the period may be a short first period or follow a year-end change).
    if (ctx.obligationPeriod) return ctx.obligationPeriod.end;
    return alignAnnualLandmark(ctx.financialYearEnd, ctx.cycle.start);
  }
  if (field === "incorporationDate") {
    if (!ctx.incorporationDate) throw new MissingDeadlineInputError("Incorporation date is required");
    return ctx.incorporationDate;
  }
  throw new MissingDeadlineInputError("Accounts due date is not supplied to the date engine");
}

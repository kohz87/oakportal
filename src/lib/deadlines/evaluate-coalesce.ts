import { evaluateDateExpression } from "./evaluate-date-expression";
import { MissingDeadlineInputError } from "./missing-deadline-input-error";
import type { MilestoneExpression } from "./date-expression-schema";
import type { DateOnly, EngineContext } from "./types";

// COALESCE returns the first candidate that has every input it needs, and reports the last missing input when none does.
export function evaluateCoalesce(candidates: MilestoneExpression[], ctx: EngineContext): DateOnly {
  let lastMissing: MissingDeadlineInputError | null = null;
  for (const candidate of candidates) {
    try {
      return evaluateDateExpression(candidate, ctx);
    } catch (error) {
      if (!(error instanceof MissingDeadlineInputError)) throw error;
      lastMissing = error;
    }
  }
  throw lastMissing ?? new MissingDeadlineInputError("COALESCE has no candidate");
}

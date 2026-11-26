import type { DateSource } from "./date-expression-schema";
import { evaluateSource } from "./evaluate-source";
import type { DateOnly, EngineContext } from "./types";

// The date an operation starts from: its source, or the cycle start when it has none.
export function baseOfSource(source: DateSource | undefined, ctx: EngineContext): DateOnly {
  return source ? evaluateSource(source, ctx) : ctx.cycle.start;
}

import type { PurgeStep } from "./purge-types";
import { purgeQuote } from "./purge-quote";

// The SQL of one step. mode "count" reads the rows the step would touch; "run" changes them.
export function purgeStepSql(step: PurgeStep, mode: "count" | "run"): string {
  const table = purgeQuote(step.table) + " t";
  if (mode === "count") return "SELECT count(*)::int AS n FROM " + table + " WHERE " + step.where;
  if (step.kind === "clear") return "UPDATE " + purgeQuote(step.table) + " t SET " + purgeQuote(step.column ?? "") + " = NULL WHERE " + step.where;
  return "DELETE FROM " + table + " WHERE " + step.where;
}

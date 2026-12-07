import { isRecord } from "@/lib/db/is-record";
import { isWholeInRange } from "./is-whole-in-range";
import { DEFAULT_SIMPLE_EXPRESSION, type SimpleExpressionDraft } from "./simple-expression-draft";
import { simpleSourceFrom } from "./simple-source-from";

// The simple fields that show a stored date rule exactly. Anything else returns null and stays as JSON.
export function simpleExpressionFrom(stored: unknown): SimpleExpressionDraft | null {
  if (!isRecord(stored)) return null;
  const keys = Object.keys(stored).sort().join(",");
  const kind = stored.kind;
  if (kind === "DAY_OF_MONTH" && keys === "day,kind" && isWholeInRange(stored.day, 1, 31)) {
    return { ...DEFAULT_SIMPLE_EXPRESSION, kind, day: String(stored.day) };
  }
  if (kind === "FIXED_DATE_IN_ASSESSMENT_YEAR" && keys === "day,kind,month"
    && isWholeInRange(stored.day, 1, 31) && isWholeInRange(stored.month, 1, 12)) {
    return { ...DEFAULT_SIMPLE_EXPRESSION, kind, day: String(stored.day), month: String(stored.month) };
  }
  if ((kind === "ADD_CALENDAR_DAYS" || kind === "ADD_MONTHS_MONTH_END") && keys === "amount,kind,source"
    && isWholeInRange(stored.amount, -3660, 3660)) {
    const source = simpleSourceFrom(stored.source);
    if (source === null) return null;
    return { ...DEFAULT_SIMPLE_EXPRESSION, kind, source, amount: String(stored.amount) };
  }
  return null;
}

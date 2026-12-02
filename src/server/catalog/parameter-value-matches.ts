import { isRealDayKey } from "@/lib/time/is-real-day-key";
import type { RuleParameter } from "./validate-rule-defaults";

// Whether a default value fits its parameter definition (type, and the options of an ENUM).
export function parameterValueMatches(parameter: RuleParameter, value: unknown): boolean {
  switch (parameter.type) {
    case "STRING":
      return typeof value === "string";
    case "INTEGER":
      return Number.isInteger(value);
    case "DECIMAL":
      return typeof value === "number" && Number.isFinite(value);
    case "BOOLEAN":
      return typeof value === "boolean";
    case "DATE":
      return typeof value === "string" && isRealDayKey(value);
    case "ENUM": {
      const options = (parameter.validation as { options?: unknown } | null)?.options;
      return Array.isArray(options) && typeof value === "string" && options.includes(value);
    }
    default:
      return false;
  }
}

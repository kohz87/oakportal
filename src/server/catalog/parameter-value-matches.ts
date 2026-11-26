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
      return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(value + "T00:00:00Z").toISOString().slice(0, 10) === value;
    case "ENUM": {
      const options = (parameter.validation as { options?: unknown } | null)?.options;
      return Array.isArray(options) && typeof value === "string" && options.includes(value);
    }
    default:
      return false;
  }
}

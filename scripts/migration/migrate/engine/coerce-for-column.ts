import { toDateOnlyColumn } from "../transform/date-only";
import { parsePgArray } from "../transform/pg-array";
import { pickEnumValue } from "../transform/enum-value";
import type { TargetColumn } from "./target-columns";

export type Coerced = { ok: true; value: unknown } | { ok: false; reason: string };

// Converts one value to the form Prisma takes for its target column. Enum values the target does not have fail.
export function coerceForColumn(value: unknown, col: TargetColumn, enums: Set<string> | null): Coerced {
  if (value === null || value === undefined) return { ok: true, value: null };
  try {
    if (col.dataType === "date") return { ok: true, value: toDateOnlyColumn(value) };
    if (col.dataType.startsWith("timestamp")) {
      const date = value instanceof Date ? value : new Date(String(value));
      if (Number.isNaN(date.getTime())) return { ok: false, reason: "not a valid date-time" };
      return { ok: true, value: date };
    }
    if (col.dataType === "USER-DEFINED") {
      if (!enums) return { ok: false, reason: "enum labels not loaded" };
      const picked = pickEnumValue(value, enums);
      return picked === null ? { ok: false, reason: `value is not a ${col.udtName} value` } : { ok: true, value: picked };
    }
    if (col.dataType === "integer" || col.dataType === "smallint") {
      const n = Number(value);
      return Number.isInteger(n) ? { ok: true, value: n } : { ok: false, reason: "not an integer" };
    }
    if (col.dataType === "bigint") return { ok: true, value: BigInt(String(value)) };
    if (col.dataType === "numeric") return { ok: true, value: String(value) };
    if (col.dataType === "ARRAY") return { ok: true, value: typeof value === "string" ? parsePgArray(value) : value };
    if (col.dataType === "boolean") return { ok: true, value: value === true || value === "true" };
    if (col.dataType === "text" || col.dataType === "character varying") return { ok: true, value: String(value) };
    return { ok: true, value };
  } catch {
    return { ok: false, reason: "value could not be converted" };
  }
}

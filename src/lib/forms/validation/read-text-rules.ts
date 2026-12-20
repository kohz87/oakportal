// The text rules of a field: length limits, number bounds, formula texts and the starts-with, contains and pattern texts.
// Text rules that are not trimmed (startsWith and the others, pattern) are kept as stored, cut or dropped at their limit.
import { readInt } from "@/lib/forms/read-json/read-int";
import { readText } from "@/lib/forms/read-json/read-text";
import type { TextRules } from "@/lib/forms/validation/field-validation";

export function readTextRules(v: Record<string, unknown>): TextRules {
  const formula = (raw: unknown) => readText(raw, 500, "drop");
  const number = (raw: unknown) => (typeof raw === "number" && Number.isFinite(raw) ? raw : null);
  const plain = (raw: unknown) => (typeof raw === "string" && raw.length > 0 ? raw.slice(0, 200) : null);
  return {
    maxLength: readInt(v.maxLength, { min: 1, max: 5000, over: "drop" }),
    minLength: readInt(v.minLength, { min: 0, max: 5000, over: "drop" }),
    min: number(v.min),
    max: number(v.max),
    equal: number(v.equal),
    minFormula: formula(v.minFormula),
    maxFormula: formula(v.maxFormula),
    equalFormula: formula(v.equalFormula),
    startsWith: plain(v.startsWith),
    containsText: plain(v.containsText),
    notContainsText: plain(v.notContainsText),
    endsWith: plain(v.endsWith),
    pattern: typeof v.pattern === "string" && v.pattern.length > 0 && v.pattern.length <= 500 ? v.pattern : null,
  };
}

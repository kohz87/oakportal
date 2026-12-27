import { ownValue } from "@/lib/own-value";
import { isoFromText } from "@/lib/templates/oak-doc/iso-from-text";
import type { FieldSpec, FieldType } from "./field-spec";

// The types whose answer can be a full date, so a template can name one of them.
export const YEAR_QUESTION_TYPES: readonly FieldType[] = ["date", "text", "choice"];

const YEAR_END = /\b(financial |fiscal )?year (end|ended|ending)\b|\bfye\b/i;
const OTHER_YEAR = /\b(first|next|last|previous|prior|comparative)\b/i;
// Names that may mean the document's year without saying so for certain ("FY ended", "Financial period ended", "First financial year end").
const MAYBE_YEAR = /\b(year|yr|period|fy ?\d*|fye|ya|reporting date|balance sheet date|made up to)\b/i;
const NOT_A_FINANCIAL_YEAR = /\b(birth|incorporation|establishment|notice|probation|payment|grace|credit|cooling|warranty|lease|tenancy|validity|appointment|employment)\b/i;

// The financial year a document is about, from its own questions: the one the template names (documentYear), else the ones whose key or
// label says year end. undefined: nothing it asks looks like a year or a period, so the company's latest year is meant. null: no year is
// certain, because the answer is blank or unreadable, two answers disagree, or a question only looks like a year. Directors' fees are then a
// marked blank, never another year's.
export function documentYearEnd(specs: readonly Pick<FieldSpec, "key" | "label" | "type" | "documentYear">[], values: Readonly<Record<string, string>>): string | null | undefined {
  const words = (text: string) => text.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[._-]+/g, " ");
  const named = (spec: (typeof specs)[number], pattern: RegExp) => pattern.test(words(spec.key)) || pattern.test(words(spec.label));
  const able = specs.filter((spec) => spec.type === "number" || YEAR_QUESTION_TYPES.includes(spec.type));
  const chosen = able.filter((spec) => spec.documentYear);
  const asked = chosen.length > 0 ? chosen : able.filter((spec) => named(spec, YEAR_END) && !named(spec, OTHER_YEAR));
  if (asked.length === 0) return able.some((spec) => named(spec, MAYBE_YEAR) && !named(spec, NOT_A_FINANCIAL_YEAR)) ? null : undefined;
  const years = new Set(asked.map((spec) => isoFromText(ownValue(values, spec.key))));
  const [only] = years;
  return years.size === 1 && only ? only : null;
}

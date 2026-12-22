import { isoFromText } from "@/lib/templates/oak-doc/iso-from-text";
import type { FieldSpec } from "./field-spec";

const YEAR_END = /\b(financial |fiscal )?year (end|ended|ending)\b|\bfye\b/i;
const OTHER_YEAR = /\b(first|next|last|previous|prior|comparative)\b/i;

// The financial year a document is about, from its own year-end question (known by its key or label). undefined: the document asks no such
// question, so the company's latest year is meant. null: it asks, but the answer is blank, unreadable, or two such answers disagree, so no
// year is certain.
export function documentYearEnd(specs: readonly Pick<FieldSpec, "key" | "label" | "type">[], values: Readonly<Record<string, string>>): string | null | undefined {
  const words = (text: string) => text.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[._-]+/g, " ");
  const asked = specs.filter((spec) => {
    const names = [words(spec.key), words(spec.label)];
    return (spec.type === "date" || spec.type === "text") && names.some((name) => YEAR_END.test(name)) && !names.some((name) => OTHER_YEAR.test(name));
  });
  if (asked.length === 0) return undefined;
  const years = new Set(asked.map((spec) => isoFromText(values[spec.key])));
  const [only] = years;
  return years.size === 1 && only ? only : null;
}

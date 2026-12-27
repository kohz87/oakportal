import { countNoun } from "@/lib/labels/count-noun";
import { fieldSource } from "@/lib/live-doc/field-source";
import type { LiveSource } from "@/lib/live-doc/live-state-schema";
import { isUnknownField } from "@/lib/templates/fields/is-unknown-field";
import { PLACEHOLDER_CATALOGUE } from "@/lib/templates/placeholder-catalogue";
import type { TemplateField } from "./template-fields";

const SOURCES: Partial<Record<LiveSource, string>> = { company: "Filled in from the company record", contact: "Filled in from the contact", firm: "Filled in from your firm’s details", date: "The day the document is made", agreement: "Filled in from the agreement" };
// What every record can say. Others may have nothing there: a person outside a part for each of them, or a date an agreement was not given.
const ALWAYS: ReadonlySet<string> = new Set(PLACEHOLDER_CATALOGUE.map(({ key }) => key));

// What the card beside a field says: where its value comes from, whether somebody has to fill it in, and how often it is used. field: what is known of one that is asked. each: whom its place is repeated for, "each director".
export function fieldFacts({ key, name, field, each = null, uses }: { key: string; name?: string; field?: TemplateField; each?: string | null; uses: number }): { source: string; needed: string; used: string } {
  const used = "Used in " + countNoun(uses, "place") + (field?.library ? ", only in sections of the library" : "");
  const isAsked = key.startsWith("item.");
  if (each !== null && !isAsked) return { source: "Filled in for " + each, needed: "Nothing to fill in", used };
  if (field === undefined || !isAsked) {
    if (isUnknownField(key, name)) return { source: "Not a known field", needed: "Has to be written into each document", used };
    const source = SOURCES[fieldSource(key)];
    if (source) return { source, needed: ALWAYS.has(key) ? "Nothing to fill in" : "Filled in when the record has it", used };
  }
  return { source: isAsked ? "Asked for " + (each ?? "each person") : "Asked in each document", needed: field?.optional ? "May stay blank" : "Has to be filled in", used };
}

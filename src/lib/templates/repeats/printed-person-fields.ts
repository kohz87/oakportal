import type { PartialMap } from "@/lib/templates/render-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { listCopies } from "./list-copies";
import { personFieldUses } from "./person-field-uses";
import { readRepeatRows } from "./read-repeat-rows";
import type { RepeatPerson } from "./to-repeat-rows";

// Every field about a person that this document prints, with the person: once for each copy its rules per person let through. It says which
// ones have no value, and whose ID number is printed.
export function printedPersonFields(doc: TiptapNode, decisions: readonly { id: string; on: boolean }[], data: Record<string, unknown>, partials: PartialMap): { key: string; person: RepeatPerson }[] {
  return listCopies(doc, decisions, (section) => readRepeatRows(section, data)).flatMap(({ section, row, blocks }) =>
    section && row ? personFieldUses(section, blocks, partials).map((key) => ({ key, person: row as RepeatPerson })) : [],
  );
}

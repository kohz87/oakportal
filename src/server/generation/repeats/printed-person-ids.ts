import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import type { PartialMap } from "@/lib/templates/render-types";
import { printedPersonFields } from "@/lib/templates/repeats/printed-person-fields";

// The ID-number fields the repeated sections of this document print, and whose each is: only the people a section really prints, so nobody
// else's number is read.
export function printedPersonIds(contentJson: unknown, decisions: readonly { id: string; on: boolean }[], data: Record<string, unknown>, partials: PartialMap): { field: string; key: string }[] {
  if (!isTiptapNode(contentJson)) return [];
  return printedPersonFields(contentJson, decisions, data, partials).flatMap(({ key, person }) => (key.endsWith(".identificationNumber") && person.idKey ? [{ field: key, key: person.idKey }] : []));
}

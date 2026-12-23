import { hidesEmptyDetails } from "@/lib/templates/empty-details/hides-empty-details";
import { mayBeEmpty } from "@/lib/templates/empty-details/may-be-empty";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import type { PartialMap } from "@/lib/templates/render-types";
import { printedPersonFields } from "@/lib/templates/repeats/printed-person-fields";

// The fields about a person that this document prints without a value for at least one of them, each once. Not those that print nothing when they are empty.
export function missingPersonFields(contentJson: unknown, decisions: readonly { id: string; on: boolean }[], data: Record<string, unknown>, partials: PartialMap): string[] {
  if (!isTiptapNode(contentJson)) return [];
  const hides = hidesEmptyDetails(contentJson);
  const blank = printedPersonFields(contentJson, decisions, data, partials).filter(({ key, person }) => (person.values[key] ?? "").trim() === "" && !(hides && mayBeEmpty(key, (other) => person.values[other] ?? "")));
  return [...new Set(blank.map((one) => one.key))];
}

import { hidesEmptyDetails } from "@/lib/templates/empty-details/hides-empty-details";
import { isToldWhenEmpty } from "@/lib/templates/empty-details/is-told-when-empty";
import { mayBeEmpty } from "@/lib/templates/empty-details/may-be-empty";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import type { PartialMap } from "@/lib/templates/render-types";
import { printedPersonFields } from "@/lib/templates/repeats/printed-person-fields";

// The fields about a person that this document prints without a value for at least one of them, each once. missing: those that are marked and have to be filled. blank: those that print nothing, which is only told.
export function emptyPersonFields(contentJson: unknown, decisions: readonly { id: string; on: boolean }[], data: Record<string, unknown>, partials: PartialMap): { missing: string[]; blank: string[] } {
  if (!isTiptapNode(contentJson)) return { missing: [], blank: [] };
  const hides = hidesEmptyDetails(contentJson);
  const empty = printedPersonFields(contentJson, decisions, data, partials)
    .filter(({ key, person }) => (person.values[key] ?? "").trim() === "")
    .map(({ key, person }) => ({ key, isHidden: hides && mayBeEmpty(key, (other) => person.values[other] ?? "") }));
  const keys = (isHidden: boolean) => [...new Set(empty.filter((one) => one.isHidden === isHidden).map((one) => one.key))];
  return { missing: keys(false), blank: keys(true).filter(isToldWhenEmpty) };
}

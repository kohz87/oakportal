import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import type { PartialMap } from "@/lib/templates/render-types";
import { printedPersonFields } from "@/lib/templates/repeats/printed-person-fields";

// The fields about a person that this document prints without a value for at least one of them, each once.
export function missingPersonFields(contentJson: unknown, decisions: readonly { id: string; on: boolean }[], data: Record<string, unknown>, partials: PartialMap): string[] {
  if (!isTiptapNode(contentJson)) return [];
  const blank = printedPersonFields(contentJson, decisions, data, partials).filter(({ key, person }) => (person.values[key] ?? "").trim() === "");
  return [...new Set(blank.map((one) => one.key))];
}

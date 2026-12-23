import { fieldLabel } from "@/lib/labels/field-label";
import type { DocumentSeal } from "@/lib/seal/document-seal";
import type { PartialMap } from "@/lib/templates/render-types";
import { sealPart } from "../signing/seal/seal-part";

// What a document is read from that the person at the page has no hand in: the wording of its template and of the standard clauses named in it, its values from the company's
// record and who is on record. Two of them, compared, tell what somebody else changed from what this person did.
export function sealReading(input: { contentJson: unknown; partials: PartialMap; record: Readonly<Record<string, string>>; labels: Readonly<Record<string, { label: string }>>; lists: unknown }): DocumentSeal {
  const text = JSON.stringify(input.contentJson);
  return Object.assign(
    sealPart("wording", "the standard wording", [text, ...[...input.partials].filter(([name]) => text.includes(name))]),
    sealPart("lists", "the people on record", input.lists),
    ...Object.entries(input.record).map(([key, value]) => sealPart("record " + key, input.labels[key]?.label || fieldLabel(key), value)),
  ) as DocumentSeal;
}

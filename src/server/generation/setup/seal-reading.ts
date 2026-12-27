import { fieldLabel } from "@/lib/labels/field-label";
import type { DocumentSeal } from "@/lib/seal/document-seal";
import type { PartialMap } from "@/lib/templates/render-types";
import type { PersonQuestionSection } from "../person-answers/person-question-types";
import { sealPart } from "../signing/seal/seal-part";

// What a document is read from that the person at the page has no hand in: the wording of its template and of the standard clauses in it, its values from the company's
// record, who is on record, its service agreement and the dates and term of that. Two of them, compared, tell what somebody else changed from what this person did.
export function sealReading(input: { contentJson: unknown; agreement?: unknown; agreed?: Readonly<Record<string, { value: string }>>; partials: PartialMap; record: Readonly<Record<string, string>>; labels: Readonly<Record<string, { label: string }>>; lists: readonly PersonQuestionSection[] | undefined; clauses: readonly { id: string; name: string; doc: unknown }[] }): DocumentSeal {
  const text = JSON.stringify(input.contentJson);
  return Object.assign(
    sealPart("wording", "the standard wording", [text, ...[...input.partials].filter(([name]) => text.includes(name))]),
    ...(input.agreement ? [sealPart("agreement", "the service agreement", input.agreement)] : []),
    // Named like the record: "the effective date" says more than "the service agreement".
    ...Object.entries(input.agreed ?? {}).map(([key, { value }]) => sealPart("agreed " + key, input.labels[key]?.label || fieldLabel(key), value)),
    // Each by itself, so that a resolution this person adds or takes out changes nothing of the others (document-view.ts).
    ...input.clauses.map((clause) => sealPart("clause " + clause.id, "the wording of “" + clause.name + "”", clause.doc)),
    // The people alone: another name of the company is no other people.
    ...(input.lists ?? []).map((list) => sealPart("list " + list.section, "the people on record", list.companies.map(({ officers, shareholders }) => ({ officers, shareholders })))),
    ...Object.entries(input.record).map(([key, value]) => sealPart("record " + key, input.labels[key]?.label || fieldLabel(key), value)),
  ) as DocumentSeal;
}

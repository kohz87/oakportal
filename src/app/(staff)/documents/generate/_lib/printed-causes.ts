import type { DocumentSeal } from "@/lib/seal/document-seal";
import { listLiveFields } from "@/lib/live-doc/list-live-fields";
import type { OpenedDocument } from "./setup-types";

// Of all a document was read from (sealReading), what can show on its page: no value of the record or the agreement that no place of its text prints, and nobody on record where it lists nobody.
export function printedCauses({ live, word }: Pick<OpenedDocument, "live" | "word">, seal: DocumentSeal): DocumentSeal {
  if (word) return seal;
  const fields = listLiveFields(live);
  const keys = new Set(fields.map(({ key }) => key));
  const hasPeople = Object.keys(live.state.people).some((list) => list.startsWith("repeat.")) || fields.some(({ person }) => person);
  return Object.fromEntries(Object.entries(seal).filter(([part]) => (/^(record|agreed) /.test(part) ? keys.has(part.slice(part.indexOf(" ") + 1)) : part.startsWith("list ") ? hasPeople : true)));
}

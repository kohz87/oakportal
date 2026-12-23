import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { numberClauses } from "./number-clauses";
import { numberHolder } from "./number-holder";
import type { DocumentNumbers, NumberedPart } from "./numbering-types";

// Works out every number of a document from the parts it uses: numbered sections count 1, 2, 3; the numbered lists in one become its clauses
// 1.1, 1.2, going on from list to list; lists inside a clause count (a), (b). The editor and the printed page both use this, so they agree.
export function numberDocument(parts: readonly NumberedPart[]): DocumentNumbers {
  const out: DocumentNumbers = { marks: new Map(), clauseLists: new Set(), sections: new Map() };
  let count = 0;
  for (const { id, numbered, numberStop, blocks } of parts) {
    if (!numbered) continue;
    const holder = numberHolder(blocks);
    const lists = blocks.filter((block: TiptapNode) => block.type === "orderedList" && block.content?.some((item) => item.content?.[0]?.type === "paragraph"));
    // A number that nobody can see would leave a gap, so a section with no place for one is passed over.
    if (!holder && lists.length === 0) continue;
    const label = String(++count);
    if (id !== null && !out.sections.has(id)) out.sections.set(id, label);
    if (holder) out.marks.set(holder, { label: numberStop ? label + "." : label, level: 1 });
    let last = 0;
    for (const list of lists) last = numberClauses(list, label, 0, last, out);
  }
  return out;
}

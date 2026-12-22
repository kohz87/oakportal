import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { clauseLabel } from "./clause-label";
import type { DocumentNumbers } from "./numbering-types";

// Numbers the items of one numbered list as clauses, going on from `from`, and gives back the last number used. The number stands on an item's
// first paragraph; a numbered list inside an item counts one level deeper, and anything else in it is moved in under the clause.
export function numberClauses(list: TiptapNode, section: string, depth: number, from: number, out: DocumentNumbers): number {
  let n = from;
  out.clauseLists.add(list);
  for (const item of list.content ?? []) {
    out.clauseLists.add(item);
    let inner = 0;
    (item.content ?? []).forEach((block, index) => {
      if (index === 0 && block.type === "paragraph") out.marks.set(block, { label: clauseLabel(section, depth, ++n), level: depth + 1 });
      else if (block.type === "orderedList") inner = numberClauses(block, section, depth + 1, inner, out);
      else out.marks.set(block, { label: null, level: depth + 1 });
    });
  }
  return n;
}

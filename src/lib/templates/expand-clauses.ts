import { blockLine } from "./block-line";
import type { PartialMap } from "./render-types";
import { isSectionNode } from "./sections/is-section-node";
import { PARTIAL_LINE } from "./placeholder-token";
import type { TiptapNode } from "./tiptap-types";

// The blocks with the wording of the given standard clauses in place of the lines that name them, as printing puts it there. A clause that
// is not given stays a link, and so does one inside itself. Give one clause to copy its own wording and keep the clauses inside it linked.
export function expandClauses(blocks: readonly TiptapNode[], clauses: PartialMap, stack: readonly string[] = []): TiptapNode[] {
  return blocks.flatMap((block) => {
    if (isSectionNode(block)) return [{ ...block, content: expandClauses(block.content ?? [], clauses, stack) }];
    const name = PARTIAL_LINE.exec(blockLine(block))?.[1];
    const clause = name && !stack.includes(name) ? clauses.get(name) : undefined;
    return name && clause ? expandClauses(clause.content ?? [], clauses, [...stack, name]) : [block];
  });
}

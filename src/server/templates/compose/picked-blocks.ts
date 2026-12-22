import { clauseLine } from "@/lib/templates/clause-line";
import type { ComposeMode } from "@/lib/templates/compose/compose-types";
import { expandClauses } from "@/lib/templates/expand-clauses";
import type { PartialMap } from "@/lib/templates/render-types";
import { sectionClause } from "@/lib/templates/sections/section-clause";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The blocks a picked part has in the new template. Linked: the line that names its clause (sharedAs, when it was made one just now). Own copy:
// its text, or the wording of the clause it consists of; a clause that is only part of its text stays linked, as in any copy.
export function pickedBlocks(blocks: readonly TiptapNode[], mode: ComposeMode, clauses: PartialMap, sharedAs: string | undefined): TiptapNode[] {
  if (sharedAs !== undefined) return [clauseLine(sharedAs)];
  const name = sectionClause({ type: "doc", content: [...blocks] });
  const wording = mode === "own" && name !== null ? clauses.get(name) : undefined;
  return name !== null && wording ? expandClauses(blocks, new Map([[name, wording]])) : [...blocks];
}

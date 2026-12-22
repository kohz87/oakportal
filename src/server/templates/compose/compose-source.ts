import type { ComposeSource } from "@/lib/templates/compose/compose-types";
import { outlinePieces } from "@/lib/templates/compose/outline-pieces";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import type { Clauses } from "./load-clauses";

// One stored template as something to pick sections from. A Word template has none.
export function composeSource(row: { id: string; name: string; version: number; isActive: boolean; contentJson: unknown; placeholders: unknown }, clauses: Clauses): ComposeSource {
  const { id, name, version, isActive: active, contentJson, placeholders } = row;
  const word = isOakDocTemplate(contentJson);
  const pieces = !word && isTiptapNode(contentJson) ? outlinePieces({ name, doc: contentJson, placeholders, clauses: clauses.docs, clauseLabel: clauses.labelOf }) : [];
  return { id, name, version, word, active, pieces };
}

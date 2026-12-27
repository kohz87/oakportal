import type { Node as ProseNode } from "@tiptap/pm/model";
import { findJoinedTables } from "../find-joined-tables";

// Whether the text has a table in pieces (look.cut, or find-joined-tables.ts), which prints as one.
export function hasCutTables(doc: ProseNode): boolean {
  let found = findJoinedTables(doc).below.size > 0;
  doc.descendants((node) => {
    if (node.type.name === "table") found ||= (node.attrs.look as { cut?: number } | null)?.cut !== undefined;
    return !found && !node.isTextblock;
  });
  return found;
}

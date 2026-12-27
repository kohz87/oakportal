import type { Node as ProseNode } from "@tiptap/pm/model";

// Whether the text has a table in pieces (look.cut), which prints as one.
export function hasCutTables(doc: ProseNode): boolean {
  let found = false;
  doc.descendants((node) => {
    if (node.type.name === "table") found ||= (node.attrs.look as { cut?: number } | null)?.cut !== undefined;
    return !found && !node.isTextblock;
  });
  return found;
}

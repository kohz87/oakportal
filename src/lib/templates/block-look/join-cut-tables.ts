import type { TiptapNode } from "@/lib/templates/tiptap-types";

const [OPENS, ENDS] = [/^<table[^>]*><tbody>/, "</tbody></table>"];

// The printed blocks one after the other, with the rows of each piece that goes on (cut-table-goes-on.ts) put in the table above it: one table, whose columns and merged cells then stand as if it had never been cut. A piece that begins a new page (breaks) stays by itself.
export function joinCutTables(blocks: readonly { node: TiptapNode; html: string }[], goesOn: ReadonlySet<TiptapNode>, breaks: ReadonlySet<unknown>): string {
  const printed: string[] = [];
  for (const { node, html } of blocks) {
    const above = printed.at(-1);
    if (goesOn.has(node) && !breaks.has(node) && above?.endsWith(ENDS) && OPENS.test(html)) printed[printed.length - 1] = above.slice(0, -ENDS.length) + html.replace(OPENS, "");
    else printed.push(html);
  }
  return printed.join("\n");
}

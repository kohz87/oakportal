import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { Block } from "./convert-types";

// Blocks as the editor's nodes, with neighbouring list lines gathered into lists, one inside another by depth. A numbered list starts at the
// number its first line has, and a line whose number does not follow on, or is written in another way, starts a list of its own.
export function listNodes(blocks: readonly Pick<Block, "node" | "list">[]): TiptapNode[] {
  const out: TiptapNode[] = [];
  // The lists a next line can go on, from the outside in: how deep Word says each is, and the number it has reached.
  let open: { level: number; reached: number; list: TiptapNode; form: string }[] = [];
  for (const { node, list } of blocks) {
    if (!list) {
      open = [];
      out.push(node);
      continue;
    }
    const type = list.ordered ? "orderedList" : "bulletList";
    open = open.filter((one) => one.level <= list.level);
    let last = open.at(-1);
    if (last?.level === list.level && (last.list.type !== type || (list.ordered && (list.number !== last.reached + 1 || last.form !== (list.form ?? ""))))) {
      open.pop();
      last = open.at(-1);
    }
    if (last?.level !== list.level) {
      const made: TiptapNode = { type, ...(list.ordered && list.number > 1 ? { attrs: { start: list.number } } : {}), content: [] };
      (last?.list.content!.at(-1)!.content ?? out).push(made);
      last = { level: list.level, reached: 0, list: made, form: list.form ?? "" };
      open.push(last);
    }
    last!.reached = list.number;
    last!.list.content!.push({ type: "listItem", content: [node] });
  }
  return out;
}

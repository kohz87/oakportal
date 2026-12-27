import { Fragment, type ResolvedPos } from "@tiptap/pm/model";
import { TextSelection } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import { OAK_SECTION } from "@/lib/templates/sections/oak-section-name";
import { linkNodes } from "./link-nodes";
import type { PartialOption } from "./PartialMenu";

const BLOCKS: Readonly<Record<string, string>> = { bulletList: "list", orderedList: "list", heading: "heading", table: "table", blockquote: "quote" };

// Puts a section of the library where the cursor is, as lines of its own. Its words print only there (stray-links.ts), so with the cursor in a list, a heading, a table or a block it goes after that, and nothing that is selected is taken away.
// Answers what to say about it then, or null when it went where the cursor is.
export function putLink(editor: Editor, one: PartialOption): string | null {
  const { schema, selection } = editor.state;
  const { $from, $to } = selection;
  const topOf = ($at: ResolvedPos) => ($at.depth > 0 && $at.node(1).type.name === OAK_SECTION ? 2 : 1);
  if ([$from, $to].every(($at) => $at.parent.type.name === "paragraph" && $at.depth === topOf($at))) {
    editor.chain().focus().insertContent(linkNodes(one)).run();
    return null;
  }
  const top = topOf($to);
  const block = $to.depth >= top ? $to.node(top) : $to.nodeBefore;
  const at = $to.depth >= top ? $to.after(top) : $to.pos;
  const nodes = Fragment.from(linkNodes(one).map((node) => schema.nodeFromJSON(node)));
  const { tr } = editor.state;
  tr.insert(at, nodes);
  tr.setSelection(TextSelection.near(tr.doc.resolve(at + nodes.size), -1));
  editor.view.dispatch(tr.scrollIntoView());
  editor.commands.focus();
  return "Put after the " + ((block && BLOCKS[block.type.name]) ?? "block") + ": a section stands on a line of its own.";
}

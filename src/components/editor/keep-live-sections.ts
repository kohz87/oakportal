import { Fragment, type Node as ProseNode } from "@tiptap/pm/model";
import { Selection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { textSectionIds } from "@/lib/live-doc/text-section-ids";
import { OAK_SECTION } from "@/lib/templates/sections/oak-node-schemas";

// After an edit that took a section away (everything selected and deleted or typed over) or split one, puts the sections back that the document has
// on: each once, in its order. A section whose text was deleted stays as an empty one, and loose text goes into the section before it, else
// the first. Null when nothing is wrong. Sections go away only with their tick, a person's copy with the person.
export function keepLiveSections(transactions: readonly Transaction[], before: EditorState, after: EditorState): Transaction | null {
  if (!transactions.some((tr) => tr.docChanged)) return null;
  const live = after.doc.attrs.live as LiveState | null;
  const wanted = live ? textSectionIds(live) : [];
  if (wanted.length === 0) return null;
  const idOf = (node: ProseNode) => (node.type.name === OAK_SECTION ? String(node.attrs.id) : null);
  const now: (string | null)[] = [];
  after.doc.forEach((node) => void now.push(idOf(node)));
  if (now.join() === wanted.join()) return null;
  const shells = new Map<string, ProseNode>();
  for (const doc of [before.doc, after.doc]) doc.forEach((node) => void (idOf(node) && shells.set(idOf(node)!, node)));
  const contents = new Map<string, ProseNode[]>();
  const loose: ProseNode[] = [];
  let into = loose;
  after.doc.forEach((node) => {
    const id = idOf(node);
    if (id !== null && wanted.includes(id)) {
      into = contents.get(id) ?? [];
      contents.set(id, into);
    }
    if (id === null) into.push(node);
    else node.forEach((child) => void into.push(child));
  });
  contents.set(wanted[0]!, [...loose, ...(contents.get(wanted[0]!) ?? [])]);
  const empty = after.schema.nodes.paragraph!;
  const sections = wanted.flatMap((id) => {
    const shell = shells.get(id);
    const blocks = contents.get(id) ?? [];
    return shell ? [shell.type.create(shell.attrs, blocks.length > 0 ? blocks : [empty.create()])] : [];
  });
  const tr = after.tr.replaceWith(0, after.doc.content.size, Fragment.from(sections));
  // The cursor stays after what was typed, or goes to the start.
  const typed = loose.reduce((size, node) => size + node.nodeSize, 0);
  return tr.setSelection(Selection.near(tr.doc.resolve(1 + typed), typed > 0 ? -1 : 1));
}

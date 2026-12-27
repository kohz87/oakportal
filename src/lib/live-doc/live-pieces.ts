import { listPieces } from "@/lib/templates/sections/list-pieces";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { isEmptiedLine } from "./is-emptied-line";
import type { LiveDocument } from "./live-document";
import { liveScope } from "./live-scope";
import { readLiveField } from "./read-live-field";
import { roleField } from "./role-field";
import { copyOwner } from "./people/copy-owner";
import type { IdNumbers } from "./printed-live-value";

// What a live document prints, piece by piece (its sections and the text between them), each with whose copy it is. own: a copy of its text that is the caller's to change, whose nodes the pieces hold.
export function livePieces({ state }: LiveDocument, own: TiptapNode, idNumbers: IdNumbers = new Map()) {
  return listPieces(own).map(({ section, blocks: all }) => {
    const owner = section && copyOwner(state, section.attrs.id);
    const { scope: values, row } = liveScope(state, owner, idNumbers);
    const scope = { ...values, labelOf: (key: string) => readLiveField(state, roleField(state, section?.attrs.id ?? null, key))?.label ?? key };
    // A section must hold a paragraph; one with nothing else in it was emptied, and prints nothing. Not a line to sign on, nor room that is there on purpose (is-emptied-line.ts).
    const blocks = section && all.length === 1 && isEmptiedLine(all[0]!) ? [] : all;
    return { section: owner?.pattern.attrs ?? section?.attrs ?? null, copy: owner ? { person: owner.person.key, section: owner.pattern.attrs.id } : null, row, expanded: blocks.map((node) => ({ node, scope })) };
  });
}

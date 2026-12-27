import { OAK_TAB } from "@/lib/templates/tabs/tab-html";
import { Extension } from "@tiptap/core";
import { DOMSerializer, type Node as ProseNode } from "@tiptap/pm/model";
import { NodeSelection, Plugin, PluginKey } from "@tiptap/pm/state";
import type { DecorationSet } from "@tiptap/pm/view";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { OAK_FIELD, OAK_SIGNATURE, type FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { flattenPastedSections } from "./flatten-pasted-sections";
import { keepLiveSections } from "./keep-live-sections";
import { keepSignatureIds } from "./keep-signature-ids";
import { liveDecorations } from "./live-decorations";
import { livePlace } from "./live-place";
import { liveProblems } from "./live-problems";
import { liveSectionView } from "./live-section-view";
import { madeTextKeys } from "./made-text-keys";
import { FIELD_DATA } from "./read-field-attrs";
import { settlePastedFields } from "./settle-pasted-fields";
import { nodeFieldLook } from "./node-field-look";
import { shownFieldText } from "./shown-field-text";

export type LiveUpkeepOptions = {
  // The document as it was made, to mark what was rewritten since; null marks nothing.
  made: LiveDocument | null;
  // A field was clicked, or Enter was pressed on it.
  onField: (pos: number) => void;
};

// A click on either opens the box that changes its value.
const OPENS: ReadonlySet<string> = new Set([OAK_FIELD, OAK_SIGNATURE]);
const KEY = new PluginKey<DecorationSet>("liveUpkeep");

// Everything a live document needs from its editor besides the nodes: it draws the values, opens a field that is clicked, keeps the sections
// whole and the signature blocks apart, and copies and pastes fields.
export const LiveUpkeep = Extension.create<LiveUpkeepOptions>({
  name: "liveUpkeep",
  addOptions() {
    return { made: null, onField: () => undefined };
  },
  addProseMirrorPlugins() {
    const { editor, options } = this;
    const { schema } = editor;
    const made = options.made && madeTextKeys(schema, options.made);
    const liveNow = () => editor.state.doc.attrs.live as LiveState | null;
    const copied = new DOMSerializer(
      { ...DOMSerializer.nodesFromSchema(schema), [OAK_FIELD]: (node) => ["span", { [FIELD_DATA]: JSON.stringify(node.attrs) }, shownFieldText(liveNow(), node.attrs as FieldAttrs, nodeFieldLook(node.marks))] },
      DOMSerializer.marksFromSchema(schema),
    );
    const clicked = (node: ProseNode, pos: number, direct: boolean) => {
      if (direct && OPENS.has(node.type.name)) options.onField(pos);
      return false;
    };
    return [
      new Plugin({ appendTransaction: keepLiveSections }),
      new Plugin({ appendTransaction: keepSignatureIds }),
      livePlace(),
      liveSectionView(),
      new Plugin<DecorationSet>({
        key: KEY,
        state: {
          init: (_config, state) => liveDecorations(state.doc, made),
          apply: (tr, old) => (tr.docChanged ? liveDecorations(tr.doc, made) : old),
        },
        props: {
          decorations: (state) => KEY.getState(state),
          clipboardSerializer: copied,
          clipboardTextSerializer: (slice) =>
            slice.content.textBetween(0, slice.content.size, "\n\n", (leaf) => (leaf.type.name === OAK_FIELD ? shownFieldText(liveNow(), leaf.attrs as FieldAttrs, nodeFieldLook(leaf.marks)) : leaf.type.name === "hardBreak" ? "\n" : leaf.type.name === OAK_TAB ? "\t" : "")),
          transformPastedHTML: (html) => settlePastedFields(html, liveNow()),
          transformPasted: flattenPastedSections,
          handleClickOn: (_view, _pos, node, nodePos, _event, direct) => clicked(node, nodePos, direct),
          // The second press of a double click closes what the first one opened.
          handleDoubleClickOn: (_view, _pos, node, nodePos, _event, direct) => clicked(node, nodePos, direct),
          handleKeyDown: (view, event) => {
            const { selection } = view.state;
            if (event.key !== "Enter" || !(selection instanceof NodeSelection) || !OPENS.has(selection.node.type.name)) return false;
            options.onField(selection.from);
            return true;
          },
        },
      }),
      // After the values: its tooltip counts.
      liveProblems(),
    ];
  },
});

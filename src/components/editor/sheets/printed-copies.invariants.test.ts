import { Editor, type JSONContent } from "@tiptap/core";
import { DecorationSet, Decoration } from "@tiptap/pm/view";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { letterRule } from "@/lib/templates/letter/letter-rule";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";
import { buildEditorExtensions } from "../editor-extensions";
import { readLiveEditor } from "../read-live-editor";
import { printLive } from "./print-live";
import { SHEET_ROOMS } from "./sheet-rooms";

const words = fc.array(fc.constantFrom("ZZ", "the", "company", "resolves", "{{company.name}}"), { minLength: 1, maxLength: 12 }).map((all) => all.join(" "));
const paragraph = fc.tuple(words, fc.constantFrom(null, "justify", "center"), fc.constantFrom(null, "9pt", "14pt")).map(([text, textAlign, fontSize]): TiptapNode => ({
  type: "paragraph",
  attrs: { textAlign },
  content: [{ type: "text", text, ...(fontSize ? { marks: [{ type: "textStyle", attrs: { fontSize } }] } : {}) }],
}));
const block: fc.Arbitrary<TiptapNode> = fc.oneof(
  paragraph,
  fc.array(paragraph, { minLength: 1, maxLength: 3 }).map((all) => ({ type: "bulletList", content: all.map((one) => ({ type: "listItem", content: [one] })) })),
  fc.array(paragraph, { minLength: 2, maxLength: 4 }).map((all) => ({ type: "table", content: [{ type: "tableRow", content: all.map((one) => ({ type: "tableCell", content: [one] })) }] })),
  fc.constant({ type: "oakSignature", attrs: { role: "Director", fields: ["signature", "name"], purpose: null, place: null } }),
);
const sections = fc.array(fc.record({ numbered: fc.boolean(), pageBreakBefore: fc.boolean(), content: fc.array(block, { minLength: 1, maxLength: 5 }) }), { minLength: 1, maxLength: 4 });
const documentOf = (all: { content: TiptapNode[] }[]) =>
  makeLiveExample({ type: "doc", attrs: { letter: "now" }, content: all.map(({ content, ...attrs }, at) => ({ type: "oakSection", attrs: { id: "s" + at, title: "ZZ " + at, use: "on", rule: null, repeat: null, ...attrs }, content })) }, { company: { name: "ZZ Kopi Lane Pte. Ltd." } });

// There is no page here: an editor without one gets its plugins by hand.
function open({ doc, state }: ReturnType<typeof documentOf>): Editor {
  const follows = letterRule(doc, { doc, state }) === "now";
  const editor = new Editor({ element: null, extensions: buildEditorExtensions({ live: { made: null, onField: () => undefined }, follows }), content: { ...doc, attrs: { ...doc.attrs, live: state } } as JSONContent });
  editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));
  return editor;
}

describe("the sheets on the screen and what is stored and printed", () => {
  it("the copy the pages are measured on is the printed document, but for the mark that says where each block stands", () => {
    fc.assert(
      fc.property(sections, (all) => {
        const live = documentOf(all);
        const { state, storage } = open(live);
        const { body } = printLive(state.doc, storage.sheetRooms.follows);
        const places = [...body.matchAll(/--oak-at:(\d+)/g)].map(([, at]) => state.doc.nodeAt(Number(at)));
        expect(places.length).toBeGreaterThan(0);
        for (const node of places) expect(node && (node.isTextblock || node.isAtom)).toBe(true);
        expect(body.replace(/--oak-at:\d+;?/g, "").replaceAll(' style=""', "")).toBe(renderLiveHtml(live));
      }),
      { numRuns: 200 },
    );
  });

  it("the rooms before the pages change nothing in the text, and are no step for Undo", () => {
    fc.assert(
      fc.property(sections, (all) => {
        const editor = open(documentOf(all));
        const before = JSON.stringify(readLiveEditor(editor.state.doc));
        const { doc } = editor.state;
        const rooms = doc.children.map((_node, index) => Decoration.node(doc.resolve(0).posAtIndex(index), doc.resolve(0).posAtIndex(index + 1), { "data-oak-room": "zz-" + index }));
        editor.view.dispatch(editor.state.tr.setMeta(SHEET_ROOMS, DecorationSet.create(doc, rooms)).setMeta("addToHistory", false));
        expect(SHEET_ROOMS.getState(editor.state)!.find()).toHaveLength(rooms.length);
        expect(editor.state.doc).toBe(doc);
        expect(JSON.stringify(readLiveEditor(editor.state.doc))).toBe(before);
        expect(editor.can().undo()).toBe(false);
      }),
      { numRuns: 50 },
    );
  });
});

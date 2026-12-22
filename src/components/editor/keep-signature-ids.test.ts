import { Editor, type JSONContent } from "@tiptap/core";
import { Fragment, Slice } from "@tiptap/pm/model";
import { describe, expect, it } from "vitest";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import { listSignatureNodes } from "@/lib/live-doc/list-signature-nodes";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { toggleSection } from "@/lib/live-doc/toggle-section";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../tests/helpers/make-live-example";
import { buildEditorExtensions } from "./editor-extensions";
import { putLiveDocument } from "./put-live-document";
import { readLiveEditor } from "./read-live-editor";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const sign = (role: string): TiptapNode => ({ type: "oakSignature", attrs: { role, fields: ["signature"] } });
const section = (id: string, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: newSectionAttrs(id, "ZZ " + id, "on"), content });
const START = makeLiveExample({ type: "doc", content: [section("a", line("ZZ"), sign("Chairman"), sign("Secretary")), section("b", line("ZZ b"), sign("Witness"))] }, {});

// There is no page here: an editor without one gets its plugins by hand.
function open({ doc, state }: LiveDocument): Editor {
  const editor = new Editor({ element: null, extensions: buildEditorExtensions({ live: { made: null, onField: () => undefined } }), content: { ...doc, attrs: { live: state } } as JSONContent });
  editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));
  return editor;
}
const now = (editor: Editor) => {
  const live = readLiveEditor(editor.state.doc);
  return checkLiveJson({ contentJson: live.doc, liveState: live.state });
};
const ids = (editor: Editor) => now(editor).doc.content!.map((node) => listSignatureNodes(node).map(({ attrs }) => [attrs!.role, attrs!.id]));
function find(editor: Editor, role: string) {
  let at = -1;
  editor.state.doc.descendants((node, pos) => void (node.attrs.role === role && (at = pos)));
  return { at, node: editor.state.doc.nodeAt(at)! };
}

describe("the ids of signature blocks in the editor", () => {
  it("stay with their blocks when another is deleted, and come back with Undo", () => {
    const editor = open(START);
    const start = ids(editor);
    const { at, node } = find(editor, "Chairman");
    editor.view.dispatch(editor.state.tr.delete(at, at + node.nodeSize));
    expect(ids(editor)).toEqual([[start[0]![1]], start[1]]);
    editor.commands.undo();
    expect(ids(editor)).toEqual(start);
  });

  it("are new for a pasted copy, in its own section and in another", () => {
    const editor = open(START);
    const start = ids(editor);
    for (const role of ["Secretary", "Witness"]) {
      const { node } = find(editor, "Chairman");
      const { at, node: beside } = find(editor, role);
      editor.view.dispatch(editor.state.tr.replace(at + beside.nodeSize, at + beside.nodeSize, new Slice(Fragment.from(node), 0, 0)));
    }
    const after = ids(editor);
    expect(after.map((own) => own.map(([role]) => role))).toEqual([["Chairman", "Secretary", "Chairman"], ["Witness", "Chairman"]]);
    expect(after[0]!.slice(0, 2)).toEqual(start[0]);
    expect(after[1]![0]).toEqual(start[1]![0]);
    const all = after.flat().map(([, id]) => id);
    expect(all.slice(2).filter((id) => id !== start[1]![0]![1]).every((id) => /^s[0-9a-f]{24}$/.test(id as string))).toBe(true);
  });

  it("stay as they were through switching a section off and on", () => {
    const editor = open(START);
    const start = ids(editor);
    for (const on of [false, true]) editor.view.dispatch(putLiveDocument(editor.state, toggleSection(now(editor), "b", on, "person")));
    expect(ids(editor)).toEqual(start);
  });
});

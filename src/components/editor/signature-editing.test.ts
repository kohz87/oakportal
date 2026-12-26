import { Editor, type JSONContent } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import { dropEmptyLooks } from "@/lib/templates/block-look/drop-empty-looks";
import { findTemplateDocProblem } from "@/lib/templates/sections/find-template-doc-problem";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { buildEditorExtensions } from "./editor-extensions";
import { insertSignature } from "./insert-signature";
import { pieceRanges } from "./piece-ranges";
import { readSignatureAttrs } from "./read-signature-attrs";
import { selectedSignature } from "./selected-signature";
import { setSignatureAttrs } from "./set-signature-attrs";

const para = (text?: string): JSONContent => ({ type: "paragraph", ...(text ? { content: [{ type: "text", text }] } : {}) });
const section = (id: string, content: JSONContent[]): JSONContent => ({ type: "oakSection", attrs: newSectionAttrs(id, id, "on"), content });
const open = (content: JSONContent[]) => new Editor({ element: null, extensions: buildEditorExtensions({ sections: true }), content: { type: "doc", content } });
const shape = (editor: Editor) => (editor.getJSON().content ?? []).map((node) => (node.type === "oakSection" ? (node.content ?? []).map((child) => child.type) : node.type));

describe("a signature block in the editor", () => {
  it("goes after the paragraph the cursor is in, inside its section, takes an empty line's place, and is selected", () => {
    const editor = open([section("a", [para("ZZ"), para()]), section("b", [para("ZZ")])]);
    editor.view.dispatch(insertSignature(editor.state, "Director"));
    expect(shape(editor)).toEqual([["paragraph", "oakSignature", "paragraph"], ["paragraph"]]);
    expect(selectedSignature(editor.state)?.attrs).toEqual({ role: "Director", fields: ["signature", "name", "date"], purpose: null, place: null });
    // With the block selected, the next one goes after it.
    editor.view.dispatch(insertSignature(editor.state, ""));
    expect(shape(editor)[0]).toEqual(["paragraph", "oakSignature", "oakSignature", "paragraph"]);
    const empty = open([section("a", [para()])]);
    empty.view.dispatch(empty.state.tr.setSelection(TextSelection.near(empty.state.doc.resolve(pieceRanges(empty.state.doc)[0]!.from + 1))));
    empty.view.dispatch(insertSignature(empty.state, ""));
    expect(shape(empty)).toEqual([["oakSignature"]]);
    for (const one of [editor, empty]) expect(findTemplateDocProblem(one.getJSON() as TiptapNode)).toBeNull();
  });

  it("keeps its settings through a change, and stays selected so that they stay open", () => {
    const editor = open([section("a", [para("ZZ")])]);
    editor.view.dispatch(insertSignature(editor.state, ""));
    editor.view.dispatch(setSignatureAttrs(editor.state, selectedSignature(editor.state)!, { role: "Company secretary", fields: ["signature"] }));
    expect(selectedSignature(editor.state)?.attrs).toEqual({ role: "Company secretary", fields: ["signature"], purpose: null, place: null });
    expect(findTemplateDocProblem(editor.getJSON() as TiptapNode)).toBeNull();
  });

  it("keeps the place its line has in a Word file, through copying too, and is stored without one when it has none", () => {
    const place = { line: { type: "paragraph", content: [{ type: "text", text: "____" }] }, above: 20, below: 0 };
    const attrs = { role: "", fields: ["signature"], purpose: "provider", place };
    const editor = open([section("a", [para("ZZ"), { type: "oakSignature", attrs }])]);
    const node = editor.state.doc.firstChild!.child(1);
    expect(node.attrs).toEqual(attrs);
    expect(dropEmptyLooks(editor.getJSON())).toMatchObject({ content: [{ content: [{}, { attrs }] }] });
    // What it is copied as holds it, and is read again.
    const [, copied] = node.type.spec.toDOM!(node) as unknown as [string, Record<string, string>];
    expect(readSignatureAttrs(Object.values(copied).find((one) => one.startsWith("{"))!)).toEqual(attrs);
    expect(dropEmptyLooks({ type: "oakSignature", attrs: { ...attrs, place: null } })).toEqual({ type: "oakSignature", attrs: { role: "", fields: ["signature"], purpose: "provider" } });
  });
});

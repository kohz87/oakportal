import { Editor, type JSONContent } from "@tiptap/core";
import { describe, expect, it } from "vitest";
import { findTemplateDocProblem } from "@/lib/templates/sections/find-template-doc-problem";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { buildEditorExtensions } from "./editor-extensions";
import { insertSignature } from "./insert-signature";
import { pieceRanges } from "./piece-ranges";
import { putCursorIn } from "./put-cursor-in";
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
    expect(selectedSignature(editor.state)?.attrs).toEqual({ role: "Director", fields: ["signature", "name", "date"], purpose: null });
    // With the block selected, the next one goes after it.
    editor.view.dispatch(insertSignature(editor.state, ""));
    expect(shape(editor)[0]).toEqual(["paragraph", "oakSignature", "oakSignature", "paragraph"]);
    const empty = open([section("a", [para()])]);
    empty.view.dispatch(putCursorIn(empty.state.tr, pieceRanges(empty.state.doc)[0]!.from));
    empty.view.dispatch(insertSignature(empty.state, ""));
    expect(shape(empty)).toEqual([["oakSignature"]]);
    for (const one of [editor, empty]) expect(findTemplateDocProblem(one.getJSON() as TiptapNode)).toBeNull();
  });

  it("keeps its settings through a change, and stays selected so that they stay open", () => {
    const editor = open([section("a", [para("ZZ")])]);
    editor.view.dispatch(insertSignature(editor.state, ""));
    editor.view.dispatch(setSignatureAttrs(editor.state, selectedSignature(editor.state)!, { role: "Company secretary", fields: ["signature"] }));
    expect(selectedSignature(editor.state)?.attrs).toEqual({ role: "Company secretary", fields: ["signature"], purpose: null });
    expect(findTemplateDocProblem(editor.getJSON() as TiptapNode)).toBeNull();
  });
});

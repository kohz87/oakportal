import { Editor, type JSONContent } from "@tiptap/core";
import { describe, expect, it } from "vitest";
import { dropEmptyLooks } from "@/lib/templates/block-look/drop-empty-looks";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { buildEditorExtensions } from "./editor-extensions";
import { pieceRanges } from "./piece-ranges";
import { replacePieceContent } from "./replace-piece-content";

describe("replacePieceContent", () => {
  const para = (text: string): TiptapNode => ({ type: "paragraph", attrs: { textAlign: null }, content: [{ type: "text", text }] });
  const section = (id: string, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "Part " + id, "off"), rule: { field: "nominee", op: "truthy" } }, content });
  const open = (...content: TiptapNode[]) => new Editor({ element: null, extensions: buildEditorExtensions({ sections: true }), content: { type: "doc", content } as JSONContent });

  it("changes the text of that section only, and keeps its settings", () => {
    const editor = open(section("a", para("ZZ 1")), section("b", para("{{> filing}}")), section("c", para("ZZ 3")));
    editor.view.dispatch(replacePieceContent(editor.state, pieceRanges(editor.state.doc)[1]!, [para("ZZ own"), para("{{> inner}}")]));
    editor.state.doc.check();
    expect(dropEmptyLooks(editor.getJSON())).toEqual({ type: "doc", attrs: { page: null, margins: null, emptyDetails: null }, content: [section("a", para("ZZ 1")), section("b", para("ZZ own"), para("{{> inner}}")), section("c", para("ZZ 3"))] });
  });

  it("refuses blocks the editor cannot hold and leaves the text as it was", () => {
    const editor = open(section("a", para("ZZ 1")));
    const before = editor.getJSON();
    const [piece] = pieceRanges(editor.state.doc);
    for (const bad of [{ type: "video" }, { type: "bulletList", content: [para("ZZ")] }]) expect(() => replacePieceContent(editor.state, piece!, [bad])).toThrow();
    expect(editor.getJSON()).toEqual(before);
  });
});

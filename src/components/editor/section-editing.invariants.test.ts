import { Editor, getSchema, type JSONContent } from "@tiptap/core";
import type { Transaction } from "@tiptap/pm/state";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { findTemplateDocProblem } from "@/lib/templates/sections/find-template-doc-problem";
import { listRefs } from "@/lib/templates/sections/list-refs";
import { dropEmptyLooks } from "@/lib/templates/block-look/drop-empty-looks";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { TEMPLATE_MARK_TYPES, TEMPLATE_NODE_TYPES } from "@/lib/templates/sections/template-node-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { buildEditorExtensions } from "./editor-extensions";
import { insertSection } from "./insert-section";
import { movePiece } from "./move-piece";
import { pieceRanges } from "./piece-ranges";
import { putCursorIn } from "./put-cursor-in";
import { readSectionAttrs } from "./read-section-attrs";
import { removePiece } from "./remove-piece";
import { sectionDecorations } from "./section-decorations";
import { selectedPiece } from "./selected-piece";
import { setSectionAttrs } from "./set-section-attrs";
import { wrapPiece } from "./wrap-piece";

const para = (value: string): TiptapNode => ({ type: "paragraph", attrs: { textAlign: null }, content: [{ type: "text", text: value }] });
const ref = (sectionId: string): TiptapNode => ({ type: "paragraph", attrs: { textAlign: null }, content: [{ type: "oakRef", attrs: { sectionId } }] });
const section = (id: string, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: newSectionAttrs(id, "Part " + id, "on"), content });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", attrs: { page: null, margins: null, emptyDetails: null }, content });

// There is no page here: an editor without one gets its plugins by hand.
function open(content: TiptapNode): Editor {
  const editor = new Editor({ element: null, extensions: buildEditorExtensions({ sections: true }), content: content as JSONContent });
  editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));
  return editor;
}
// As it is stored: without the empty look the editor writes on every paragraph.
const json = (editor: Editor) => dropEmptyLooks(editor.getJSON() as TiptapNode);
const ids = (editor: Editor) => pieceRanges(editor.state.doc).map((piece) => piece.attrs?.id ?? null);
const run = (editor: Editor, tr: Transaction | null) => tr && editor.view.dispatch(tr);
const at = (editor: Editor, index: number) => pieceRanges(editor.state.doc)[index]!;
const words = (node: TiptapNode): string[] => (node.type === "text" ? [node.text ?? ""] : (node.content ?? []).flatMap(words));

describe("the template editor's sections", () => {
  it("makes exactly the nodes and marks the server accepts", () => {
    const schema = getSchema(buildEditorExtensions({ sections: true }));
    expect(new Set(Object.keys(schema.nodes))).toEqual(TEMPLATE_NODE_TYPES);
    expect(new Set(Object.keys(schema.marks))).toEqual(TEMPLATE_MARK_TYPES);
    for (const options of [{}, { documentMode: true }]) expect(getSchema(buildEditorExtensions(options)).nodes.oakSection).toBeUndefined();
  });

  it("opens a stored template and gives the same JSON back, with or without sections", () => {
    for (const stored of [doc(section("a", para("ZZ one"), ref("a")), section("b", para("ZZ two"))), doc(para("ZZ plain")), doc(para("ZZ loose"), section("a", para("ZZ one")))]) {
      expect(json(open(stored))).toEqual(stored);
    }
  });

  it("whatever is added, moved, wrapped, renamed, removed or copied, the template can be saved and no text is lost by accident", () => {
    const step = fc.record({ do: fc.constantFrom("add", "up", "down", "wrap", "name", "remove", "copy", "cross", "undo"), at: fc.nat(5) });
    fc.assert(fc.property(fc.constantFrom(doc(para("ZZ 1"), para("ZZ 2")), doc(section("a", para("ZZ 1"), ref("a")), para("ZZ 2"), section("b", para("ZZ 3"), ref("a")))), fc.array(step, { maxLength: 10 }), (start, steps) => {
      const editor = open(start);
      for (const one of steps) {
        const pieces = pieceRanges(editor.state.doc);
        const piece = pieces[one.at % pieces.length]!;
        run(editor, putCursorIn(editor.state.tr, piece.from));
        expect(selectedPiece(editor.state)).toEqual(piece);
        const before = words(json(editor)).sort();
        const { state } = editor;
        if (one.do === "add") run(editor, insertSection(state));
        if (one.do === "up" || one.do === "down") run(editor, movePiece(state, piece, one.do === "up" ? -1 : 1));
        if (one.do === "wrap" && !piece.attrs) run(editor, wrapPiece(state, piece));
        if (one.do === "name" && piece.attrs) run(editor, setSectionAttrs(state, piece, { title: "ZZ new", use: "off" }));
        if (one.do === "remove") run(editor, removePiece(state, piece));
        if (one.do === "copy") run(editor, state.tr.insert(piece.from, state.doc.slice(piece.from, piece.to).content));
        // A selection from the middle of one part to the middle of the last, deleted.
        if (one.do === "cross") run(editor, state.tr.delete(Math.min(state.selection.from + 1, state.doc.content.size - 2), state.doc.content.size - 2));
        if (one.do === "undo") editor.commands.undo();
        const now = json(editor);
        expect(findTemplateDocProblem(now)).toBeNull();
        editor.state.doc.check();
        if (["add", "up", "down", "wrap", "name"].includes(one.do)) expect(words(now).sort()).toEqual(before);
      }
    }), { numRuns: 150 });
  });

  it("the first section takes the text already there with it, and a blank template becomes the section", () => {
    const editor = open(doc(para("ZZ 1"), para("ZZ 2")));
    run(editor, insertSection(editor.state));
    expect(pieceRanges(editor.state.doc).map((piece) => [piece.attrs?.title, piece.attrs?.use])).toEqual([["Main text", "required"], ["New section", "on"]]);
    expect(selectedPiece(editor.state)?.attrs?.title).toBe("New section");
    const blank = open({ type: "doc", content: [{ type: "paragraph" }] });
    run(blank, insertSection(blank.state));
    expect(pieceRanges(blank.state.doc).map((piece) => piece.attrs?.title)).toEqual(["New section"]);
  });

  it("a pasted copy gets a new id, before or after the original, and its own references follow it", () => {
    for (const place of ["from", "to"] as const) {
      const editor = open(doc(section("a", ref("a"), ref("b")), section("b", ref("a"))));
      const { from, to } = at(editor, 0);
      run(editor, editor.state.tr.insert(at(editor, 0)[place], editor.state.doc.slice(from, to).content));
      const [first, second, last] = ids(editor);
      expect(last).toBe("b");
      expect([first, second]).toContain("a");
      const copy = place === "from" ? first! : second!;
      expect(copy).not.toBe("a");
      const [one, two, three] = json(editor).content!;
      const [original, pasted] = place === "from" ? [two!, one!] : [one!, two!];
      expect(listRefs(original)).toEqual(["a", "b"]);
      expect(listRefs(pasted)).toEqual([copy, "b"]);
      expect(listRefs(three!)).toEqual(["a"]);
    }
  });

  it("cutting a section and pasting it back keeps its id", () => {
    const editor = open(doc(section("a", para("ZZ 1")), section("b", para("ZZ 2"))));
    const { from, to } = at(editor, 0);
    const cut = editor.state.doc.slice(from, to).content;
    run(editor, editor.state.tr.delete(from, to));
    run(editor, editor.state.tr.insert(editor.state.doc.content.size, cut));
    expect(ids(editor)).toEqual(["b", "a"]);
  });

  it("pasting sections into a section never puts one inside another", () => {
    const editor = open(doc(section("a", para("ZZ 1")), section("b", para("ZZ 2"))));
    const slice = editor.state.doc.slice(0, editor.state.doc.content.size);
    run(editor, putCursorIn(editor.state.tr, at(editor, 1).from));
    run(editor, editor.state.tr.replaceSelection(slice));
    expect(findTemplateDocProblem(json(editor))).toBeNull();
    expect(words(json(editor)).join(" ")).toMatch(/ZZ 1.*ZZ 1/);
  });

  it("an empty last line is not added outside the sections", () => {
    const editor = open(doc(section("a", para("ZZ 1"))));
    run(editor, editor.state.tr.insertText("x", 3));
    expect(ids(editor)).toEqual(["a"]);
  });

  it("shows a reference's section by name and marks one that was deleted", () => {
    const editor = open(doc(section("a", ref("b")), section("b", para("ZZ"))));
    const labels = () => sectionDecorations(editor.state).find().map((one) => (one as unknown as { type: { attrs: Record<string, string> } }).type.attrs);
    expect(labels()).toContainEqual({ "data-label": "Part b" });
    run(editor, setSectionAttrs(editor.state, at(editor, 1), { title: "Fees" }));
    expect(labels()).toContainEqual({ "data-label": "Fees" });
    run(editor, removePiece(editor.state, at(editor, 1)));
    expect(labels()).toContainEqual({ "data-label": "deleted section", class: "tpl-ref-gone" });
  });

  it("a section and a reference copied to the clipboard come back with the same attributes", () => {
    const schema = getSchema(buildEditorExtensions({ sections: true }));
    for (const [name, attrs] of [["oakSection", { ...newSectionAttrs("a", "ZZ <b>", "off"), rule: { field: "nominee", op: "equals", value: "Yes" }, posts: null, numberStop: null }], ["oakSection", { ...newSectionAttrs("a", "ZZ", "off"), repeat: "officers", posts: ["secretary"], numberStop: true }], ["oakRef", { sectionId: "a" }]] as const) {
      const type = schema.nodes[name]!;
      const [tag, written] = type.spec.toDOM!(type.create(attrs)) as unknown as [string, Record<string, string>];
      const rule = type.spec.parseDOM![0] as { tag: string; getAttrs: (element: unknown) => unknown };
      expect(rule.tag.startsWith(tag + "[")).toBe(true);
      expect(rule.getAttrs({ getAttribute: (key: string) => written[key] ?? null })).toEqual(attrs);
    }
  });

  it("reads pasted settings back exactly, and refuses made-up ones", () => {
    const attrs = newSectionAttrs("a", 'Fees "x" <b>', "off");
    expect(readSectionAttrs(JSON.stringify(attrs))).toEqual(attrs);
    for (const bad of [null, "", "{", "{}", JSON.stringify({ ...attrs, onclick: "x" })]) expect(readSectionAttrs(bad)).toBe(false);
  });
});

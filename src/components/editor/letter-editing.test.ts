import { Editor, getSchema, type JSONContent } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import { DEFAULT_LETTER } from "@/lib/templates/letter/page-letter";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { buildEditorExtensions } from "./editor-extensions";
import { letterDecorations } from "./letter-decorations";
import { readTypedSize } from "./read-typed-size";
import { selectionLetter } from "./selection-letter";
import { setLetter } from "./set-letter";
import { setPageLetter } from "./set-page-letter";
import { settlePastedLetter } from "./settle-pasted-letter";

const para = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const heading = (text: string): TiptapNode => ({ type: "heading", attrs: { level: 1 }, content: [{ type: "text", text }] });
const PAGE = { font: "arial", sizePt: 10, lineHeight: 1.15, afterPt: 0 } as const;

// There is no page here: an editor without one gets its plugins by hand.
// All of it in one section, as a template has it.
function open(...blocks: TiptapNode[]): Editor {
  const content = [{ type: "oakSection", attrs: newSectionAttrs("a", "ZZ", "required"), content: blocks }];
  const editor = new Editor({ element: null, extensions: buildEditorExtensions({ sections: true }), content: { type: "doc", content } as JSONContent });
  editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));
  return editor;
}
// Places are counted in the section.
const select = (editor: Editor, from: number, to = from) => editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, from + 1, to + 1)));
const marksIn = (editor: Editor) => ((editor.getJSON() as TiptapNode).content ?? []).flatMap((section) => section.content ?? []).flatMap((block) => (block.content ?? []).map((node) => [node.text, node.marks?.find((mark) => mark.type === "textStyle")?.attrs ?? null] as const).map(([text, attrs]) => [text, attrs && { fontFamily: attrs.fontFamily, fontSize: attrs.fontSize }]));

describe("the font and size controls", () => {
  it("give the selected words a font and a size, one Undo each, and take them away again", () => {
    const editor = open(para("ZZ one two"));
    const start = editor.getJSON();
    select(editor, 4, 7);
    setLetter(editor, { font: "times" });
    editor.view.dispatch(editor.state.tr.setMeta("addToHistory", false));
    setLetter(editor, { sizePt: 10.5 });
    expect(marksIn(editor)).toEqual([["ZZ ", null], ["one", { fontFamily: "times", fontSize: "10.5pt" }], [" two", null]]);
    expect(selectionLetter(editor.state, PAGE)).toEqual({ font: "times", sizePt: 10.5 });
    setLetter(editor, { font: null });
    expect(selectionLetter(editor.state, PAGE)).toEqual({ font: "arial", sizePt: 10.5 });
    setLetter(editor, { sizePt: null });
    expect(editor.getJSON()).toEqual(start);
    editor.commands.undo();
    expect(editor.getJSON()).not.toEqual(start);
    for (let i = 0; i < 4; i++) editor.commands.undo();
    expect(editor.getJSON()).toEqual(start);
  });

  it("show the value of the selection, blank when it is mixed, and the page's own where words have none", () => {
    const editor = open(heading("ZZ title"), para("ZZ one"), para("ZZ two"));
    const [first, second] = [12, 20];
    select(editor, first);
    expect(selectionLetter(editor.state, PAGE)).toEqual({ font: "arial", sizePt: 10 });
    expect(selectionLetter(editor.state, undefined)).toEqual({ font: "default", sizePt: "default" });
    select(editor, 2);
    expect(selectionLetter(editor.state, PAGE)).toEqual({ font: "arial", sizePt: 14.5 });
    select(editor, first, first + 2);
    setLetter(editor, { font: "georgia" });
    select(editor, first, second + 2);
    expect(selectionLetter(editor.state, PAGE)).toEqual({ font: null, sizePt: 10 });
    editor.commands.selectAll();
    expect(selectionLetter(editor.state, PAGE)).toEqual({ font: null, sizePt: null });
  });

  it("at a cursor count for what is typed next", () => {
    const editor = open(para("ZZ "));
    select(editor, 4);
    setLetter(editor, { sizePt: 20 });
    expect(selectionLetter(editor.state, PAGE).sizePt).toBe(20);
    editor.view.dispatch(editor.state.tr.insertText("big"));
    expect(marksIn(editor)).toEqual([["ZZ ", null], ["big", { fontFamily: null, fontSize: "20pt" }]]);
  });

  it("set the font of the whole template in one step, which Undo takes back, and the default leaves nothing behind", () => {
    const editor = open(para("ZZ"));
    setPageLetter(editor, PAGE);
    expect(pageLetterOf(editor.getJSON())).toEqual(PAGE);
    expect(marksIn(editor)).toEqual([["ZZ", null]]);
    editor.commands.undo();
    expect(pageLetterOf(editor.getJSON())).toBeNull();
    setPageLetter(editor, PAGE);
    setPageLetter(editor, DEFAULT_LETTER);
    expect(editor.getJSON().attrs).toEqual({ page: null, margins: null, emptyDetails: null, fields: null });
  });

  it("read a size as people type it, and nothing else", () => {
    expect(["10", "10,5", " 11 pt ", "10.3", "4", "400", "", "big", "1e1", "-9"].map(readTypedSize)).toEqual([10, 10.5, 11, 10.5, 8, 36, null, null, null, null]);
  });
});

describe("the text on the screen", () => {
  it("gives a list item and paragraph the look its words share, so its number has it", () => {
    const styled = (text: string, fontSize: string | null): TiptapNode => ({ type: "text", text, marks: [{ type: "textStyle", attrs: { fontFamily: "times", fontSize } }] });
    const item = (...content: TiptapNode[]): TiptapNode => ({ type: "orderedList", content: [{ type: "listItem", content: [{ type: "paragraph", content }] }] });
    const stylesOf = (node: TiptapNode) => letterDecorations(open(node).state.doc).find().map((one) => (one as unknown as { type: { attrs: { style: string } } }).type.attrs.style);
    const times = "font-family:Liberation Serif,Times New Roman,serif";
    expect(stylesOf(item(styled("ZZ", "20pt"), styled("two", "20pt")))).toEqual([times + ";font-size:20pt", times + ";font-size:20pt"]);
    expect(stylesOf(item(styled("ZZ", "20pt"), styled("two", null)))).toEqual([times, times]);
    expect(stylesOf(para("ZZ"))).toEqual([]);
  });
});

describe("text pasted from Word", () => {
  it("keeps the fonts and sizes of the list and drops the others", () => {
    const word =
      '<html><head><style><!-- p.MsoNormal, li.MsoNormal {margin:0cm; font-size:12.0pt; font-family:"Times New Roman",serif;} .MsoChpDefault{font-size:10.0pt} --></style></head>' +
      "<body><p class=MsoNormal>ZZ plain <span style='font-size:9.5pt;font-family:\"Arial\",sans-serif;mso-fareast-font-family:SimSun'>small</span> <b style='font-family:Wingdings;font-size:80pt'>odd</b></p></body></html>";
    const pasted = settlePastedLetter(word);
    expect(pasted).toContain('<p class="MsoNormal"><span style="font-family:Liberation Serif,Times New Roman,serif;font-size:12pt">ZZ plain');
    expect(pasted).toContain('<span style="font-family:Liberation Sans,Arial,sans-serif;font-size:9.5pt">small</span>');
    expect(pasted.slice(pasted.indexOf("<body>"))).not.toMatch(/Wingdings|80pt|SimSun|mso-/);
  });

  it("leaves text that names no font as it is", () => {
    const plain = "<p>ZZ <b>bold</b> &amp; more</p>";
    expect(settlePastedLetter(plain)).toBe(plain);
  });

  it("the schema of every editor has a place for them", () => {
    for (const options of [{}, { sections: true }, { documentMode: true }, { live: { made: null, onField: () => undefined } }]) {
      expect(Object.keys(getSchema(buildEditorExtensions(options)).marks.textStyle!.spec.attrs!)).toEqual(expect.arrayContaining(["fontFamily", "fontSize"]));
    }
  });
});

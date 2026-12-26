import { Editor, type JSONContent } from "@tiptap/core";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { buildDocx } from "@/lib/docx/build-docx";
import { paragraphLookSchema } from "@/lib/templates/block-look/block-look-schemas";
import { ownMarginsOf } from "@/lib/templates/margins/own-margins-of";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { OAK_TAB, TAB_HTML } from "@/lib/templates/tabs/tab-html";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { readEditableHtml } from "@/server/generation/read-editable-html";
import { prepareTemplateWrite } from "@/server/templates/prepare-template-write";
import { buildEditorExtensions } from "./editor-extensions";
import { readTypedMargin } from "./read-typed-margin";
import { readTypedStops } from "./read-typed-stops";
import { setPageMargins } from "./set-page-margins";
import { setParagraphLook } from "./set-paragraph-look";

// There is no page here: an editor without one gets its plugins by hand.
function open(content: object, options: Parameters<typeof buildEditorExtensions>[0] = { sections: true }): Editor {
  const editor = new Editor({ element: null, extensions: buildEditorExtensions(options), content: content as JSONContent });
  editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));
  return editor;
}
const words = (text: string) => ({ type: "text", text });
const tabbed = { type: "doc", content: [{ type: "paragraph", content: [words("ZZ To"), { type: OAK_TAB }, words("ZZ value")] }] };

describe("page margins in the template editor", () => {
  it("are read as people type them, and nothing else", () => {
    expect(["25.4", "25,4 mm", " 20mm ", "0", "19.126", "80", "90", "100"].map(readTypedMargin)).toEqual([25.4, 25.4, 20, 0, 19.13, 80, 90, 100]);
    for (const wrong of ["", "wide", "-3", "1e1", "100.1", "2 5", "25.4 cm"]) expect(readTypedMargin(wrong), wrong).toBeNull();
  });

  it("are set for the whole template in one step, which Undo takes back, and the workspace's leave nothing behind", () => {
    const editor = open({ type: "doc", content: [{ type: "paragraph", content: [words("ZZ")] }] });
    const own = { top: 20.3, right: 25.4, bottom: 20.3, left: 25.4 };
    setPageMargins(editor, own);
    expect(ownMarginsOf(editor.getJSON())).toEqual(own);
    editor.commands.undo();
    expect(ownMarginsOf(editor.getJSON())).toBeNull();
    setPageMargins(editor, { ...own, top: 400 });
    expect(ownMarginsOf(editor.getJSON())).toBeNull();
    setPageMargins(editor, own);
    // The workspace's own, which may be finer than a template's.
    setPageMargins(editor, { top: 20.123, right: 25.4, bottom: 19.0476, left: 0.1 + 0.2 });
    expect(ownMarginsOf(editor.getJSON())).toEqual({ top: 20.12, right: 25.4, bottom: 19.05, left: 0.3 });
    setPageMargins(editor, null);
    const { contentJson } = prepareTemplateWrite(editor.getJSON() as TiptapNode);
    expect(JSON.stringify(contentJson)).not.toContain("margins");
  });
});

describe("a tab in the text", () => {
  it("is read in stops as people type them, and nothing else", () => {
    expect(["", "144", "283.5, 144 pt; 144", " 72  36 "].map(readTypedStops)).toEqual([[], [144], [144, 283.5], [36, 72]]);
    const many = (count: number) => Array.from({ length: count }, (_one, index) => index + 1).join(" ");
    expect([readTypedStops("1200"), readTypedStops(many(40))?.length]).toEqual([[1200], 40]);
    for (const wrong of ["wide", "-5", "144, x", "1e3", "12345", "0", "0, 72", "1200.5", many(41)]) expect(readTypedStops(wrong), wrong).toBeNull();
    // Whatever is read can be set.
    for (const typed of ["1200", many(40), "0.05"]) expect(paragraphLookSchema.safeParse({ tabs: readTypedStops(typed) }).success, typed).toBe(true);
  });

  it("is the same in every editor, one piece to delete, and goes to the page and the Word file as a tab with its stops", async () => {
    for (const options of [{ sections: true }, {}, { live: { made: null, onField: () => undefined } }] as const) expect(open(tabbed, options).getJSON().content![0]!.content!.map((one) => one.type)).toEqual(["text", OAK_TAB, "text"]);
    const editor = open({ type: "doc", content: [{ type: "oakSection", attrs: newSectionAttrs("a", "ZZ", "required"), content: (tabbed as { content: object[] }).content }] });
    editor.commands.setTextSelection(4);
    setParagraphLook(editor, { tabs: [144] });
    const html = renderTemplateHtml({ contentJson: prepareTemplateWrite(editor.getJSON() as TiptapNode).contentJson, data: {}, partials: [] });
    expect(html).toContain("ZZ To" + TAB_HTML + "ZZ value");
    // It is still there after the page was opened and saved as HTML.
    expect(readEditableHtml(html)).toMatch(/--oak-look:\s*tab/);
    const file = await buildDocx({ title: "ZZ", pageSize: "A4", margins: { top: 25, right: 20, bottom: 25, left: 20 }, headerHtml: "", footerHtml: "", bodyHtml: readEditableHtml(html) });
    const xml = await (await JSZip.loadAsync(file)).file("word/document.xml")!.async("string");
    expect(xml).toMatch(/<w:tab w:val="left" w:pos="2880"\/>/);
    expect(xml).toContain("<w:tab/>");

    const [first] = editor.state.doc.firstChild!.firstChild!.children;
    editor.commands.setNodeSelection(2 + first!.nodeSize);
    editor.commands.deleteSelection();
    expect(editor.state.doc.textContent).toBe("ZZ ToZZ value");
  });
});

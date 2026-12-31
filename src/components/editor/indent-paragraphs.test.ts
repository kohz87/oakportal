import { Editor, type JSONContent } from "@tiptap/core";
import { describe, expect, it } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { prepareTemplateWrite } from "@/server/templates/prepare-template-write";
import { buildEditorExtensions } from "./editor-extensions";
import { indentParagraphs } from "./indent-paragraphs";
import { nextIndent } from "./next-indent";

const line = (text: string, look?: object) => ({ type: "paragraph", ...(look ? { attrs: { look } } : {}), content: [{ type: "text", text }] });
const item = (...content: object[]) => ({ type: "listItem", content });
// There is no page here: an editor without one gets its plugins by hand.
function open(content: object[], options: Parameters<typeof buildEditorExtensions>[0] = {}): Editor {
  const editor = new Editor({ element: null, extensions: buildEditorExtensions(options), content: { type: "doc", content } as JSONContent });
  editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));
  return editor;
}
const looks = (editor: Editor) => (editor.getJSON().content ?? []).map((node) => (node.attrs as { look?: unknown } | undefined)?.look ?? null);
// The cursor in the middle of these words.
const put = (editor: Editor, words: string) => {
  editor.state.doc.descendants((node, pos) => void (node.isText && node.text === words && editor.commands.setTextSelection(pos + 1)));
};

describe("moving whole paragraphs in and out", () => {
  it("goes to the next half inch, as in Word, and stops at the edge of the text and where there is still room for words", () => {
    expect([0, 10, 36, 252, 288, 400, -20].map((now) => nextIndent(now, "more"))).toEqual([36, 36, 72, 288, 288, 400, 0]);
    expect([0, 10, 36, 50, 400, -20].map((now) => nextIndent(now, "less"))).toEqual([0, 0, 0, 36, 396, -20]);
  });

  it("moves every selected paragraph in one step for Undo, and keeps the rest of its look", () => {
    const editor = open([line("ZZ one", { before: 6, first: 36 }), line("ZZ two"), line("ZZ three")]);
    editor.commands.setTextSelection({ from: 2, to: 12 });
    expect(indentParagraphs(editor, "more")).toBe(true);
    expect(looks(editor)).toEqual([{ before: 6, first: 36, left: 36 }, { left: 36 }, null]);
    editor.commands.undo();
    expect(looks(editor)).toEqual([{ before: 6, first: 36 }, null, null]);
    indentParagraphs(editor, "more");
    indentParagraphs(editor, "less");
    expect(looks(editor)).toEqual([{ before: 6, first: 36 }, null, null]);
    expect(indentParagraphs(editor, "less")).toBe(false);
  });

  it("changes the level of a list item, and never takes it out of its list", () => {
    const editor = open([{ type: "bulletList", content: [item(line("ZZ one")), item(line("ZZ two"))] }, line("ZZ after")]);
    const before = editor.getJSON();
    put(editor, "ZZ two");
    expect(indentParagraphs(editor, "less")).toBe(false);
    expect(indentParagraphs(editor, "more")).toBe(true);
    expect(editor.getJSON().content![0]!.content).toHaveLength(1);
    expect(indentParagraphs(editor, "less")).toBe(true);
    expect(editor.getJSON()).toEqual(before);
  });

  it("leaves the heading of a numbered section beside its number, and prints the text under it moved in", () => {
    const heading = { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "ZZ heading" }] };
    const section = { type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ", "required"), numbered: true }, content: [heading, line("ZZ text")] };
    const editor = open([section], { sections: true });
    put(editor, "ZZ heading");
    expect(indentParagraphs(editor, "more")).toBe(false);
    put(editor, "ZZ text");
    expect(indentParagraphs(editor, "more")).toBe(true);
    const html = renderTemplateHtml({ contentJson: prepareTemplateWrite(editor.getJSON() as TiptapNode).contentJson, data: {}, partials: [] });
    expect(html).toMatch(/<p style="[^"]*margin-left:36pt[^"]*">ZZ text/);
  });

  it("is on Ctrl+] and Ctrl+[ in every editor", () => {
    // A press as the editor hears it: the first plugin that knows the key takes it.
    const press = (editor: Editor, key: string) => {
      const event = { key, ctrlKey: true, altKey: false, shiftKey: false, metaKey: false } as KeyboardEvent;
      return editor.extensionManager.plugins.some((plugin) => plugin.props.handleKeyDown?.call(plugin, editor.view, event));
    };
    for (const options of [{}, { sections: true }, { documentMode: true }, { live: { made: null, onField: () => undefined } }] as const) {
      const editor = open([line("ZZ one")], options);
      editor.commands.setTextSelection(3);
      expect(press(editor, "]")).toBe(true);
      expect(JSON.stringify(editor.getJSON()), JSON.stringify(options)).toContain('"look":{"left":36}');
      expect(press(editor, "[")).toBe(true);
      expect(JSON.stringify(editor.getJSON()), JSON.stringify(options)).not.toContain('"left"');
    }
  });
});

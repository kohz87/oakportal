import { Editor, type JSONContent } from "@tiptap/core";
import { describe, expect, it } from "vitest";
import { TEXT_COLOURS } from "@/lib/templates/letter/text-colours";
import { findTemplateDocProblem } from "@/lib/templates/sections/find-template-doc-problem";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { buildEditorExtensions } from "./editor-extensions";
import { TextInk } from "./text-ink";

const coloured = (color: string): JSONContent => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ", marks: [{ type: "textStyle", attrs: { color } }] }] }] });
const { color: ink } = (TextInk.config.addGlobalAttributes as unknown as () => { attributes: { color: { parseHTML: (element: unknown) => string | null; renderHTML: (attrs: { color: string | null }) => Record<string, string> } } }[])()[0]!.attributes;
const pasted = (style: string, own?: string) => ink.parseHTML({ style: { color: style }, dataset: own === undefined ? {} : { oakInk: own } });

describe("the colour of words in the template editor", () => {
  it("is kept through a save and a copy when it is one of our list, and a template may have it", () => {
    for (const color of TEXT_COLOURS) {
      const doc = new Editor({ element: null, extensions: buildEditorExtensions(), content: coloured(color) }).getJSON() as TiptapNode;
      expect(doc.content![0]!.content![0]!.marks![0]!.attrs).toMatchObject({ color });
      expect(findTemplateDocProblem(doc)).toBeNull();
      const copied = ink.renderHTML({ color });
      expect([copied.style, pasted(color, copied["data-oak-ink"])]).toEqual(["color:" + color, color]);
    }
  });

  it("is not taken from text pasted from elsewhere, nor one that is not of our list", () => {
    expect([pasted("#FF0000"), pasted("red", "red;position:fixed"), ink.renderHTML({ color: "#123456;position:fixed" }), ink.renderHTML({ color: null })]).toEqual([null, null, {}, {}]);
  });

  it("cannot be saved past the editor when it is not of our list, in a template with sections or without", () => {
    const text = (color: unknown, more = {}) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ", marks: [{ type: "textStyle", attrs: { color, ...more } }] }] }] }) as TiptapNode;
    const sectioned = (doc: TiptapNode): TiptapNode => ({ type: "doc", content: [{ type: "oakSection", attrs: newSectionAttrs("a", "ZZ", "required"), content: doc.content }] });
    for (const color of ["#123456", "red", "#FF0000;position:fixed", "#ff0000", 7, {}]) for (const doc of [text(color), text(color, { fontFamily: null, fontSize: null }), sectioned(text(color))]) expect(findTemplateDocProblem(doc), String(color)).toMatch(/colour/);
    for (const doc of [text(null), text(undefined), text("#FF0000"), sectioned(text("#FF0000"))]) expect(findTemplateDocProblem(doc)).toBeNull();
  });
});

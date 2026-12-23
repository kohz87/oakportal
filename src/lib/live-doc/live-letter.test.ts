import { Editor, type JSONContent } from "@tiptap/core";
import { describe, expect, it } from "vitest";
import { buildEditorExtensions } from "@/components/editor/editor-extensions";
import { readLiveEditor } from "@/components/editor/read-live-editor";
import { stampLetter } from "@/lib/templates/letter/stamp-letter";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../tests/helpers/make-live-example";
import { checkLiveJson } from "./check-live-json";
import { renderLiveHtml } from "./render-live-html";
import { stampLiveLetter } from "./stamp-live-letter";

const PAGE = { font: "arial", sizePt: 10, lineHeight: 1.15, afterPt: 0 };
const times = { type: "textStyle", attrs: { fontFamily: "times", fontSize: "12pt" } };
const TEMPLATE = stampLetter({ type: "doc", attrs: { page: PAGE }, content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ pay {{bank.name}} now", marks: [times] }] }, { type: "paragraph", content: [{ type: "text", text: "ZZ plain" }] }] }, "now");
const live = makeLiveExample(TEMPLATE, { "bank.name": "ZZ Bank" });
const printed = (one: typeof live) => renderLiveHtml(one, new Map());

describe("a live document", () => {
  it("takes the font of its template, and prints a field in the font of the words around it", () => {
    expect(live.doc.attrs).toEqual({ page: PAGE, letter: "now" });
    const letter = "font-family:Liberation Serif,Times New Roman,serif;font-size:12pt";
    expect(printed(live)).toContain('<p style="' + letter + '">');
    expect(printed(live)).toMatch(new RegExp('<span style="' + letter + '">[^<]*(?:<[^>]*>)*ZZ Bank'));
    expect(printed(live)).toContain("<p>ZZ plain</p>");
  });

  it("keeps both through its editor and the check of a save", () => {
    const editor = new Editor({ element: null, extensions: buildEditorExtensions({ live: { made: null, onField: () => undefined } }), content: { ...live.doc, attrs: { ...live.doc.attrs, live: live.state } } as JSONContent });
    const read = readLiveEditor(editor.state.doc);
    const saved = stampLiveLetter(live, checkLiveJson({ contentJson: read.doc, liveState: read.state }, live));
    expect(saved.doc.attrs).toEqual({ page: PAGE, letter: "now" });
    expect(printed(saved)).toBe(printed(live));
  });

  it("cannot be saved with a font that is not of the list", () => {
    const withText = (attrs: Record<string, unknown>): TiptapNode => ({ ...live.doc, content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ", marks: [{ type: "textStyle", attrs }] }] }] });
    for (const doc of [{ ...live.doc, attrs: { ...live.doc.attrs, page: { ...PAGE, font: "comic" } } }, withText({ fontFamily: "Comic Sans MS", fontSize: null })]) expect(() => checkLiveJson({ contentJson: doc, liveState: live.state })).toThrow();
  });
});

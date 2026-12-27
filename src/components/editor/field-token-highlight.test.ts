import { Editor, type JSONContent } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { buildEditorExtensions } from "./editor-extensions";
import { tokenDecorations } from "./token-decorations";

const TEXT = "To {{company.name}} and {{> zz_terms}}.";
const para = (text: string): JSONContent => ({ type: "paragraph", content: [{ type: "text", text }] });
const open = (...content: JSONContent[]) => new Editor({ element: null, extensions: buildEditorExtensions({ sections: true }), content: { type: "doc", content } });
const editor = open(para(TEXT));
type Drawn = { class?: string; "data-key"?: string; "data-each"?: string; "data-zero"?: string; "data-label"?: string };
// How each code is drawn, with the text from one letter to another selected (or the cursor before the first): its name, null for a code shown as it is.
const drawn = (from: number, to = from, focused = true, { doc } = editor.state) => {
  let start = 0;
  doc.descendants((node, pos) => void (start === 0 && node.isText && (start = pos)));
  const state = { doc, selection: TextSelection.create(doc, start + from, start + to) };
  return tokenDecorations(state, focused).find().map((one) => (one as unknown as { type: { attrs: Drawn } }).type.attrs).filter((one) => one.class !== "tpl-token-code");
};
const names = (at: number, focused = true) => drawn(at, at, focused).map((one) => one["data-label"] ?? null);

describe("the fields in a template's text", () => {
  it("show their plain name on the ground of a filled in field, and a link among words that it can't print there, never that its section is missing", () => {
    expect(names(0)).toEqual(["Company name", "Section “zz_terms” can't print here"]);
    expect(drawn(0).map((one) => one.class)).toEqual(["oak-field oak-field-filled tpl-token-named", "tpl-token tpl-token-named tpl-token-stray"]);
  });

  it("show the code while the cursor touches it, from edge to edge, and only in the text that has the focus", () => {
    const [from, to] = [TEXT.indexOf("{{"), TEXT.indexOf("}}") + 2];
    for (let at = 0; at <= TEXT.length; at += 1) expect(names(at)[0] === null).toBe(at >= from && at <= to);
    expect(names(from + 1, false)[0]).not.toBeNull();
  });

  it("have an edge while any part of them is selected, and keep their name", () => {
    const [from, to] = [TEXT.indexOf("{{"), TEXT.indexOf("}}") + 2];
    for (const [first, last] of [[0, 2], [0, from], [0, from + 1], [from, to], [to - 1, to + 2], [to, to + 3]] as const) {
      const [field] = drawn(first, last);
      expect(field!["data-label"]).toBe("Company name");
      expect(field!.class!.includes("oak-field-on"), first + " to " + last).toBe(first < to && last > from);
    }
  });

  it("say for whom they print again and again, in a section for each person and between each and its end, and nowhere else", () => {
    const { state } = open(
      { type: "oakSection", attrs: { ...newSectionAttrs("a", "A", "on"), repeat: "directors" }, content: [para("{{director.name}} of {{company.name}}")] },
      { type: "oakSection", attrs: newSectionAttrs("b", "B", "on"), content: [para("{{director.name}}"), para("{{#each officers as officer}}"), para("{{officer.name}}"), para("{{/each}}"), para("{{officer.name}}")] },
    );
    const fields = drawn(0, 0, false, state).filter((one) => one["data-label"]);
    expect(fields.map((one) => one.class!.includes("tpl-token-each"))).toEqual([true, false, false, true, false]);
    expect(fields.map((one) => [one["data-key"], one["data-each"]])).toEqual([["director.name", "each director"], ["company.name", undefined], ["director.name", undefined], ["officer.name", "each officer"], ["officer.name", undefined]]);
  });

  it("tell their card the leading zero of a date", () => {
    const { state } = open({ type: "paragraph", content: ["d", "dd"].map((date) => ({ type: "text", text: "{{resolutionDate}}", marks: [{ type: "fieldLook", attrs: { date, letterCase: null, paragraphs: false } }] })) });
    expect(drawn(0, 0, false, state).map((one) => [one["data-label"], one["data-zero"]])).toEqual([["Resolution date (25)", undefined], ["Resolution date (25)", "with a leading zero: 05"]]);
  });
});

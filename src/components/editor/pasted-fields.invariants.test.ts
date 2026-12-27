import { Editor, type JSONContent } from "@tiptap/core";
import { Slice } from "@tiptap/pm/model";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { listGaps } from "@/lib/live-doc/list-gaps";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../tests/helpers/make-live-example";
import { buildEditorExtensions } from "./editor-extensions";
import { readLiveEditor } from "./read-live-editor";

const line = (words: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text: words }] });
const LIVE = makeLiveExample({ type: "doc", content: [line("ZZ {{company.name}} on {{letter.date}}.")] }, { company: { name: "ZZ Kopi Pte. Ltd." }, "letter.date": "1 Dec 2026" });

// There is no page here: an editor without one gets its plugins by hand.
const open = (options: Parameters<typeof buildEditorExtensions>[0], content: object) => {
  const editor = new Editor({ element: null, extensions: buildEditorExtensions(options), content: content as JSONContent });
  editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));
  return editor;
};
type Piece = { words: string; look: "plain" | "bold" | "link" };
// As the browser's paste gives it: the pieces in one line, at the end of the text, a mail program's links and the like in them.
const paste = (editor: Editor, pieces: readonly Piece[]) => {
  const { state } = editor;
  const content = pieces.map(({ words, look }) => ({ type: "text", text: words, ...(look === "bold" ? { marks: [{ type: "bold" }] } : look === "link" ? { marks: [{ type: "link", attrs: { href: "http://" + words.replace(/[{}\s]/g, "") } }] } : {}) }));
  const slice = Slice.fromJSON(state.schema, { content: [{ type: "paragraph", content }], openStart: 1, openEnd: 1 });
  editor.view.dispatch(state.tr.replaceRange(state.doc.content.size - 1, state.doc.content.size - 1, slice).setMeta("paste", true).setMeta("uiEvent", "paste"));
};
const pieces = (editor: Editor) => {
  const found: { text: string; isLink: boolean; field: string | null }[] = [];
  editor.state.doc.descendants((node) => void (node.isInline && found.push({ text: node.text ?? "", isLink: node.marks.some(({ type }) => type.name === "link"), field: node.type.name === "oakField" ? String(node.attrs.key) : null })));
  return found;
};
const names = fc.constantFrom("company.name", "letter.date", "director.name", "zz.email", "Company Name", "bank_name");
// A field in one piece, or broken as other programs break it, among other words.
const pasted = fc.array(
  fc.oneof(
    fc.constantFrom("ZZ", " and ", " at 5 p.m. ", "https://zz.test ", "{", "}").map((words): Piece[] => [{ words, look: "plain" }]),
    fc.record({ name: names, look: fc.constantFrom<Piece["look"]>("plain", "bold", "link"), isWhole: fc.boolean(), after: fc.constantFrom("", " ", ". ") }).map(({ name, look, isWhole, after }): Piece[] => [...(isWhole ? [{ words: "{{" + name + "}}", look }] : [{ words: "{{", look: "plain" as const }, { words: name, look }, { words: "}}", look: "plain" as const }]), ...(after ? [{ words: after, look: "plain" as const }] : [])]),
  ),
  { minLength: 1, maxLength: 6 },
).map((all) => all.flat());
const tokens = (words: string) => words.match(/\{\{[^{}]*\}\}/g) ?? [];

// Regression: a link somebody gave a field vanished at once, and typing beside one that was stored took it off.
describe("a link somebody gives a field", () => {
  const TOKENS = ["{{company.name}}", "{{Company Name}}", "{{ZZ is no field}}"];
  const HREF = "https://zz.test/kopi";
  const linked = (editor: Editor) => {
    const found: [string, string][] = [];
    editor.state.doc.descendants((node) => void node.marks.filter(({ type }) => type.name === "link").forEach(({ attrs }) => found.push([node.text ?? "", String(attrs.href)])));
    return found;
  };

  const placeOf = (editor: Editor, token: string) => {
    let place = -1;
    editor.state.doc.descendants((node, pos) => void (node.isTextblock && (place = pos + 1 + node.textContent.indexOf(token))));
    return place;
  };

  it.each(TOKENS)("stays on %s, made on the whole or on a part of it, stored, and typed beside", (token) => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: token.length - 1 }), fc.integer({ min: 1, max: token.length }), (start, length) => {
        const editor = open({ sections: true }, { type: "doc", content: [line("ZZ " + token + " at")] });
        const from = placeOf(editor, token) + start;
        editor.view.dispatch(editor.state.tr.addMark(from, Math.min(from + length, placeOf(editor, token) + token.length), editor.schema.marks.link!.create({ href: HREF })));
        expect(linked(editor)).toEqual([[token, HREF]]);
        const again = open({ sections: true }, editor.getJSON());
        for (const beside of [token.length, 0]) again.view.dispatch(again.state.tr.insert(placeOf(again, token) + beside, again.schema.text(" ")));
        expect(linked(again)).toEqual([[token, HREF]]);
        editor.destroy();
        again.destroy();
      }),
    );
  });
});

describe("a field that is pasted", () => {
  // Regression: "company.name" became a web address in the braces, which printed as they were.
  it("is one field in a template, whatever was round it, and never a link", () => {
    fc.assert(
      fc.property(pasted, (all) => {
        const editor = open({ sections: true }, { type: "doc", content: [line("ZZ ")] });
        paste(editor, all);
        const now = pieces(editor);
        const said = tokens("ZZ " + all.map(({ words }) => words).join(""));
        expect(now.flatMap((one) => (one.isLink ? [] : tokens(one.text)))).toEqual(said);
        expect(now.filter((one) => one.isLink && /[{}]|^(company|director)\.name$/.test(one.text))).toEqual([]);
        expect(editor.state.doc.textContent).toBe("ZZ " + all.map(({ words }) => words).join(""));
        editor.destroy();
      }),
    );
  });

  it("becomes the field of a made document that has it; any other stays words, is no link and is named beside what is missing", () => {
    fc.assert(
      fc.property(pasted, (all) => {
        const editor = open({ live: { made: null, onField: () => undefined } }, { ...LIVE.doc, attrs: { live: LIVE.state } });
        const before = pieces(editor).filter((one) => one.field).length;
        paste(editor, all);
        const said = tokens(all.map(({ words }) => words).join(""));
        const known = said.filter((one) => Object.hasOwn(LIVE.state.fields, one.slice(2, -2)));
        const now = pieces(editor);
        expect(now.filter((one) => one.field).slice(before).map((one) => "{{" + one.field + "}}")).toEqual(known);
        expect(now.filter((one) => one.isLink && /[{}]|^(company|director)\.name$/.test(one.text))).toEqual([]);
        expect(listGaps(readLiveEditor(editor.state.doc)!)).toEqual([...new Set(said.filter((one) => !known.includes(one)))]);
        editor.destroy();
      }),
    );
  });
});

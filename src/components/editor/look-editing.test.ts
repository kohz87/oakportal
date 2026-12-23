import { Editor, type JSONContent } from "@tiptap/core";
import { describe, expect, it } from "vitest";
import { FIELD_LOOK } from "@/lib/templates/field-look/field-look-types";
import { buildEditorExtensions } from "./editor-extensions";
import { selectedFields } from "./selected-fields";
import { selectionLook } from "./selection-look";
import { setFieldLook } from "./set-field-look";
import { setParagraphLook } from "./set-paragraph-look";

const text = (value: string, marks?: object[]) => ({ type: "text", text: value, ...(marks ? { marks } : {}) });
const open = (...content: object[]) => new Editor({ element: null, extensions: buildEditorExtensions({ sections: true }), content: { type: "doc", content } as JSONContent });
const looks = (editor: Editor) => (editor.getJSON().content ?? []).map((node) => (node.attrs as { look?: unknown } | undefined)?.look ?? null);
const UNDER = { style: "single" as const, size: 0.5 as const, gap: 1 };

describe("setting how text looks in the editor", () => {
  it("gives the selected paragraphs spacing and a line, keeps their place, and takes them away again", () => {
    const editor = open({ type: "paragraph", attrs: { look: { left: 36, before: 3 } }, content: [text("ZZ one")] }, { type: "paragraph", content: [text("ZZ two")] }, { type: "paragraph", content: [text("ZZ three")] });
    editor.commands.setTextSelection({ from: 2, to: 12 });
    expect(selectionLook(editor.state)).toMatchObject({ before: null, under: "default" });
    setParagraphLook(editor, { before: 12, line: { kind: "times", value: 1.5 }, under: UNDER });
    const set = { before: 12, line: { kind: "times", value: 1.5 }, under: UNDER };
    expect(looks(editor)).toEqual([{ left: 36, ...set }, set, null]);
    expect(selectionLook(editor.state)).toEqual({ before: 12, after: "default", line: set.line, over: "default", under: UNDER, tabs: "default" });
    // A value there is not is not set.
    setParagraphLook(editor, { before: 9999 });
    expect(looks(editor)[1]).toEqual(set);
    setParagraphLook(editor, { under: undefined });
    expect(looks(editor)[1]).toEqual({ before: 12, line: set.line });
    setParagraphLook(editor, null);
    expect(looks(editor)).toEqual([{ left: 36 }, null, null]);
  });

  it("gives the field the cursor is in a date and letters of its own, and not the words beside it", () => {
    const editor = open({ type: "paragraph", content: [text("Signed {{custom.signed}} by {{company.name}}")] });
    const at = "Signed {{cus".length + 1;
    editor.commands.setTextSelection(at);
    setFieldLook(editor, { date: "dd/MM/yyyy" });
    setFieldLook(editor, { letterCase: "upper" });
    const marked = (editor.getJSON().content![0]!.content as { text: string; marks?: { type: string; attrs: object }[] }[]).filter((one) => one.marks?.some((mark) => mark.type === FIELD_LOOK));
    expect(marked.map((one) => [one.text, one.marks![0]!.attrs])).toEqual([["{{custom.signed}}", { date: "dd/MM/yyyy", letterCase: "upper", paragraphs: false }]]);
    editor.commands.selectAll();
    expect(selectedFields(editor.state).map((one) => one.look?.date ?? null)).toEqual(["dd/MM/yyyy", null]);
    setFieldLook(editor, { date: null, letterCase: null });
    expect(JSON.stringify(editor.getJSON())).not.toContain(FIELD_LOOK);
  });
});

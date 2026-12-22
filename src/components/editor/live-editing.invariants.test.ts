import { Editor, getSchema, type JSONContent } from "@tiptap/core";
import { NodeSelection, Selection } from "@tiptap/pm/state";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { applyLiveRules } from "@/lib/live-doc/apply-live-rules";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { LIVE_MARK_TYPES, LIVE_NODE_TYPES } from "@/lib/live-doc/live-node-types";
import { setField } from "@/lib/live-doc/set-field";
import { toggleSection } from "@/lib/live-doc/toggle-section";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../tests/helpers/make-live-example";
import { buildEditorExtensions } from "./editor-extensions";
import { madeTextKeys } from "./made-text-keys";
import { nextBlankPos } from "./next-blank-pos";
import { putLiveDocument } from "./put-live-document";
import { readLiveEditor } from "./read-live-editor";
import { textBlockKey } from "./text-block-key";
import { writeOwnText } from "./write-own-text";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
const TEMPLATE: TiptapNode = {
  type: "doc",
  content: [
    section("open", { use: "required" }, line("ZZ {{company.name}}. On {{meeting.date}}.")),
    section("nom", { use: "off", numbered: true, rule: { field: "nominee", op: "equals", value: "Yes" } }, line("ZZ {{company.name}} has {{bank.name}}")),
    section("bank", { numbered: true }, line("ZZ pay {{bank.name}}"), line("ZZ {{nominee}}")),
    section("end", {}, line("ZZ the end")),
  ],
};
const START = makeLiveExample(TEMPLATE, { company: { name: "ZZ Kopi Lane Pte. Ltd." }, nominee: "No", "meeting.date": "1 Dec 2026", "bank.name": null });
const change = (value: string) => ({ value, source: "person" as const, sourceNote: null, idKey: null, at: "2026-12-23T05:00:00.000Z", byId: "zz-user" });

// There is no page here: an editor without one gets its plugins by hand.
function open({ doc, state }: LiveDocument): Editor {
  const editor = new Editor({ element: null, extensions: buildEditorExtensions({ live: { made: null, onField: () => undefined } }), content: { ...doc, attrs: { live: state } } as JSONContent });
  editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));
  return editor;
}
const now = (editor: Editor) => readLiveEditor(editor.state.doc);
const put = (editor: Editor, next: LiveDocument) => editor.view.dispatch(putLiveDocument(editor.state, next));
const answer = (live: LiveDocument, key: string, value: string) => applyLiveRules({ doc: live.doc, state: setField(live.state, { key, person: null }, change(value)) }).live;
const type = (editor: Editor, at: number, text: string) => editor.view.dispatch(editor.state.tr.setSelection(Selection.near(editor.state.doc.resolve(at))).insertText(text));
const positions = (editor: Editor, key: string) => {
  const found: number[] = [];
  editor.state.doc.descendants((node, pos) => void (node.type.name === "oakField" && node.attrs.key === key && found.push(pos)));
  return found;
};

describe("the editor of a live document", () => {
  it("makes exactly the nodes and marks the server accepts", () => {
    const schema = getSchema(buildEditorExtensions({ live: { made: null, onField: () => undefined } }));
    expect(new Set(Object.keys(schema.nodes))).toEqual(LIVE_NODE_TYPES);
    expect(new Set(Object.keys(schema.marks))).toEqual(LIVE_MARK_TYPES);
  });

  it("whatever is typed, deleted, ticked, answered, split or undone, the document can be saved and shows what the values say", () => {
    const step = fc.record({ do: fc.constantFrom("type", "delete", "all", "tick", "answer", "own", "enter", "paste", "undo", "redo"), a: fc.nat(200), b: fc.nat(200), value: fc.constantFrom("Yes", "No", "", "{{company.name}}") });
    fc.assert(fc.property(fc.array(step, { maxLength: 14 }), (steps) => {
      const editor = open(START);
      for (const one of steps) {
        const { state } = editor;
        const size = state.doc.content.size;
        const [from, to] = [one.a % size, one.b % size].sort((x, y) => x - y) as [number, number];
        if (one.do === "type") type(editor, from, one.value || "ZZ");
        if (one.do === "delete") editor.view.dispatch(state.tr.delete(from, to));
        if (one.do === "all") editor.chain().selectAll().deleteSelection().run();
        if (one.do === "enter") editor.chain().setTextSelection(from).splitBlock().run();
        if (one.do === "paste") editor.view.dispatch(state.tr.insert(from, state.doc.firstChild!));
        if (one.do === "tick") put(editor, toggleSection(now(editor), state.doc.attrs.live.sectionOrder[one.a % 4], one.b % 2 === 0, "person"));
        if (one.do === "answer") put(editor, answer(now(editor), ["nominee", "bank.name"][one.a % 2]!, one.value));
        if (one.do === "own") {
          const [pos] = positions(editor, "company.name");
          const tr = pos === undefined ? null : writeOwnText(state, pos, one.value || "ZZ own");
          if (tr) editor.view.dispatch(tr);
        }
        if (one.do === "undo") editor.commands.undo();
        if (one.do === "redo") editor.commands.redo();
        const live = now(editor);
        const stored = JSON.parse(JSON.stringify({ contentJson: live.doc, liveState: live.state }));
        expect(checkLiveJson(stored, START)).toEqual(live);
        // Opened again, it is the same.
        expect(now(open(live))).toEqual(live);
      }
    }), { numRuns: 150 });
  });

  it("one undo takes back an answer and the section it switched, together, and leaves typed text alone", () => {
    const editor = open(START);
    type(editor, 3, "ZZ mine ");
    const before = now(editor);
    put(editor, answer(before, "nominee", "Yes"));
    expect(now(editor).state.sections.nom!.on).toBe(true);
    editor.commands.undo();
    expect(now(editor)).toEqual(before);
    editor.commands.redo();
    expect(now(editor).state.fields.nominee!.value).toBe("Yes");
    expect(now(editor).state.sections.nom!.on).toBe(true);
  });

  it("the letters of one answer are one step for Undo, and typing in the text after them is another", () => {
    const editor = open(START);
    const step = {};
    for (const value of ["O", "OC", "OCB", "OCBC"]) editor.view.dispatch(putLiveDocument(editor.state, answer(now(editor), "bank.name", value)).setMeta("composition", step));
    type(editor, 3, "ZZ mine ");
    editor.commands.undo();
    expect(now(editor).state.fields["bank.name"]!.value).toBe("OCBC");
    editor.commands.undo();
    expect(now(editor)).toEqual(now(open(START)));
  });

  it("my own text stands in one place only, does not double the full stop, and stays when the value changes", () => {
    const editor = open(START);
    put(editor, toggleSection(now(editor), "nom", true, "person"));
    const [first, ...others] = positions(editor, "company.name");
    editor.view.dispatch(writeOwnText(editor.state, first!, "ZZ Other Pte. Ltd.")!);
    put(editor, answer(now(editor), "company.name", "ZZ New"));
    expect(editor.state.doc.firstChild!.textContent).toMatch(/^ZZ ZZ Other Pte\. Ltd\. On/);
    expect(positions(editor, "company.name")).toHaveLength(others.length);
    expect(writeOwnText(editor.state, 1, "ZZ")).toBeNull();
  });

  it("next blank walks through every blank in order and starts again", () => {
    const editor = open(toggleSection(START, "nom", true, "person"));
    const blanks = positions(editor, "bank.name");
    expect(blanks).toHaveLength(2);
    const seen = [1, 2, 3].map(() => {
      const pos = nextBlankPos(editor.state)!;
      editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, pos)));
      return pos;
    });
    expect(seen).toEqual([blanks[0], blanks[1], blanks[0]]);
    put(editor, answer(now(editor), "bank.name", "ZZ Bank"));
    expect(nextBlankPos(editor.state)).toBeNull();
  });

  it("only a paragraph whose words were changed counts as rewritten: a new value, a tick or a move does not", () => {
    const editor = open(START);
    const made = madeTextKeys(editor.schema, START);
    const own = () => {
      const texts: string[] = [];
      editor.state.doc.descendants((node) => void (node.isTextblock && !made.has(textBlockKey(node)) && texts.push(node.textContent)));
      return texts;
    };
    expect(own()).toEqual([]);
    put(editor, answer(now(editor), "nominee", "Yes"));
    put(editor, answer(now(editor), "bank.name", "ZZ Bank"));
    expect(own()).toEqual([]);
    type(editor, 3, "x");
    expect(own()).toHaveLength(1);
  });
});

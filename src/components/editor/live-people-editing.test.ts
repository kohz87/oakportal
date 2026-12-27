import { Editor, type JSONContent } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { openPoints } from "@/lib/live-doc/open-points";
import { addPerson } from "@/lib/live-doc/people/add-person";
import { removePerson } from "@/lib/live-doc/people/remove-person";
import { toLivePerson } from "@/lib/live-doc/people/to-live-person";
import { setField } from "@/lib/live-doc/set-field";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { makeLiveExample } from "../../../tests/helpers/make-live-example";
import { buildEditorExtensions } from "./editor-extensions";
import { liveSignatureLines } from "./live-signature-lines";
import { madeTextKeys } from "./made-text-keys";
import { nextBlankPos } from "./next-blank-pos";
import { nodeFields } from "./node-fields";
import { putLiveDocument } from "./put-live-document";
import { readLiveEditor } from "./read-live-editor";
import { textBlockKey } from "./text-block-key";

const LIST = "repeat.directors";
const row = (key: string, role = "Director") => ({ key, values: { "director.name": "ZZ " + key, "director.role": role } });
const START = makeLiveExample({ type: "doc", content: [
  { type: "oakSection", attrs: newSectionAttrs("top", "ZZ Top", "on"), content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ top" }] }] },
  { type: "oakSection", attrs: { ...newSectionAttrs("sign", "ZZ Sign", "on"), repeat: "directors" }, content: [{ type: "paragraph", content: [{ type: "text", text: "I, {{director.name}}" }] }, { type: "oakSignature", attrs: { role: "{{director.role}}", fields: ["signature", "name"] } }] },
] }, { [LIST]: [row("a"), row("b", "")] });
const C = toLivePerson(row("c"), "company");

// There is no page here: an editor without one gets its plugins by hand.
function open({ doc, state }: LiveDocument): Editor {
  const editor = new Editor({ element: null, extensions: buildEditorExtensions({ live: { made: null, onField: () => undefined } }), content: { ...doc, attrs: { live: state } } as JSONContent });
  editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));
  return editor;
}
const now = (editor: Editor) => readLiveEditor(editor.state.doc);
const put = (editor: Editor, next: LiveDocument) => editor.view.dispatch(putLiveDocument(editor.state, next));

describe("people in the editor of a live document", () => {
  it("adds and takes out a person in one step each, which Undo takes back, and nobody's copy can be deleted by hand", () => {
    const editor = open(START);
    const start = now(editor);
    put(editor, addPerson(start, LIST, C));
    const added = now(editor);
    expect(added).toEqual(now(open(addPerson(START, LIST, C))));
    put(editor, removePerson(now(editor), LIST, "a"));
    expect(now(editor).doc.content).toHaveLength(3);
    editor.commands.undo();
    expect(now(editor)).toEqual(added);
    editor.commands.undo();
    expect(now(editor)).toEqual(start);
    editor.chain().selectAll().deleteSelection().run();
    expect(now(editor).doc.content).toHaveLength(3);
  });

  it("the copy of somebody added later is not marked as own wording", () => {
    const editor = open(START);
    const made = madeTextKeys(editor.schema, START);
    put(editor, addPerson(now(editor), LIST, C));
    editor.state.doc.descendants((node) => void (node.isTextblock && expect(made.has(textBlockKey(node))).toBe(true)));
  });

  it("a signature block shows its own person, and a blank in what they sign as is the next blank until it is filled", () => {
    const editor = open(START);
    const pos = nextBlankPos(editor.state)!;
    const { doc } = editor.state;
    expect(doc.nodeAt(pos)!.type.name).toBe("oakSignature");
    const person = { list: LIST, key: "b" };
    expect(nodeFields(doc, pos)).toEqual([{ key: "role", person }]);
    const id = doc.resolve(pos).node(1).attrs.id as string;
    const lines = () => liveSignatureLines(now(editor).state, id, { role: "{{director.role}}", fields: ["signature", "name"] });
    expect(lines().map((one) => [one.text, one.mark])).toEqual([["\n\n" + "_".repeat(30), null], ["ZZ b", "filled"], [expect.any(String), "blank"]]);
    editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(doc, pos)));
    const live = now(editor);
    put(editor, { ...live, state: setField(live.state, { key: "role", person }, { value: "Chair", source: "person", sourceNote: null, idKey: null, at: "2026-12-23T05:00:00.000Z", byId: null }) });
    expect(nextBlankPos(editor.state)).toBeNull();
    expect(lines()[2]).toEqual({ text: "Chair", mark: "filled" });
  });

  // Regression: where empty details print nothing, the block of somebody without a post showed "Role" as a blank to fill, though it printed no such line.
  it.each([[true, []], [false, ["blank"]]])("a signature block of somebody without a post asks for it only where the document does (empty details print nothing: %s)", (hides, marks) => {
    const doc = { type: "doc", ...(hides ? { attrs: { emptyDetails: "nothing" } } : {}), content: [{ type: "oakSection", attrs: { ...newSectionAttrs("sign", "ZZ Sign", "on"), repeat: "directors" as const }, content: [{ type: "oakSignature", attrs: { role: "{{director.role}}", fields: ["signature", "name"] } }] }] };
    const live = makeLiveExample(doc, { [LIST]: [row("a"), row("b", "")] });
    const [a, b] = live.doc.content!.map((one) => liveSignatureLines(live.state, String(one.attrs!.id), { role: "{{director.role}}", fields: ["signature", "name"] }).slice(1));
    expect(a).toEqual([{ text: "ZZ a", mark: "filled" }, { text: "Director", mark: "filled" }]);
    expect(b![0]).toEqual({ text: "ZZ b", mark: "filled" });
    expect(b!.slice(1).filter(({ text }) => text !== "").map(({ mark }) => mark)).toEqual(marks);
    expect(openPoints(live).blanks).toBe(marks.length);
  });
});

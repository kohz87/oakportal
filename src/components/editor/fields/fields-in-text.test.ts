import { Editor, type JSONContent } from "@tiptap/core";
import { TextSelection, type Transaction } from "@tiptap/pm/state";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { FieldDefinition } from "@/lib/templates/own-fields/field-definition-schema";
import { readDefinitions } from "@/lib/templates/own-fields/read-definitions";
import { ASKED_DATE_LOOKS } from "@/lib/templates/field-look/asked-date-looks";
import { findTemplateDocProblem } from "@/lib/templates/sections/find-template-doc-problem";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { textFieldKeys } from "@/lib/templates/own-fields/text-field-keys";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { buildEditorExtensions } from "../editor-extensions";
import { SECTION_VIEW } from "../section-view";
import { tokenDecorations } from "../token-decorations";
import { typingPlace } from "../typing-place";
import { readFieldForm, type FieldForm } from "./field-form";
import { fieldPlaces } from "./field-places";
import { fieldUsedText } from "./field-used-text";
import { kindOfWords } from "./kind-of-words";
import { pasteWithFields } from "./paste-with-fields";
import { removeField } from "./remove-field";
import { selectedWords } from "./selected-words";
import { writeField } from "./write-field";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
const amount: FieldDefinition = { key: "amount", label: "Amount", type: "currency" };
// There is no page here: an editor without one gets its plugins by hand.
function open(...content: TiptapNode[]): Editor {
  const editor = new Editor({ element: null, extensions: buildEditorExtensions({ sections: true }), content: { type: "doc", content } as JSONContent });
  editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));
  return editor;
}
const plain = (editor: Editor) => JSON.parse(JSON.stringify(editor.getJSON())) as TiptapNode;
const run = (editor: Editor, tr: Transaction) => editor.view.dispatch(tr);
const select = (editor: Editor, words: string) => {
  let at = -1;
  editor.state.doc.descendants((node, pos) => void (node.isText && node.text!.includes(words) && (at = pos + node.text!.indexOf(words))));
  run(editor, editor.state.tr.setSelection(TextSelection.create(editor.state.doc, at, at + words.length)));
};
const FORM: FieldForm = { label: "Amount", type: "text", choices: [], groups: [], service: [], needed: true, help: "", usual: "", perPerson: false };

describe("a field made while writing", () => {
  it("goes in at the cursor with what it is, in one step that Undo takes back", () => {
    const editor = open(section("a", {}, line("ZZ pays here.")));
    select(editor, "here");
    expect(selectedWords(editor.state)).toBe("here");
    run(editor, writeField(editor.state, { ...amount, usual: "1,200" }, { look: null }));
    expect(editor.state.doc.textContent).toBe("ZZ pays {{amount}}.");
    expect(readDefinitions(plain(editor))).toEqual([{ ...amount, usual: "1,200" }]);
    expect(findTemplateDocProblem(plain(editor))).toBeNull();
    editor.commands.undo();
    expect(editor.state.doc.textContent).toBe("ZZ pays here.");
    expect(readDefinitions(plain(editor))).toEqual([]);
  });

  it("keeps the letters of the words it takes the place of, and a date its look", () => {
    const editor = open(section("a", {}, { type: "paragraph", content: [{ type: "text", text: "Dated " }, { type: "text", text: "1 May 2027", marks: [{ type: "bold" }] }] }));
    select(editor, "1 May 2027");
    run(editor, writeField(editor.state, { key: "signed_on", label: "Signed on", type: "date" }, { look: ASKED_DATE_LOOKS[3]! }));
    expect(editor.state.doc.textContent).toBe("Dated {{signed_on}} day of {{signed_on}}, {{signed_on}}");
    const parts = plain(editor).content![0]!.content![0]!.content!.slice(1);
    expect(parts.every(({ marks }) => marks?.some(({ type }) => type === "bold"))).toBe(true);
    // No date any more: its places print whole.
    run(editor, writeField(editor.state, { key: "signed_on", label: "Signed on", type: "text" }));
    expect(JSON.stringify(plain(editor))).not.toContain("MMMM");
    expect(findTemplateDocProblem(plain(editor))).toBeNull();
  });

  it("shows its name in every place, and a new name everywhere at once, while its key and all else stay", () => {
    const editor = open(section("a", {}, line("{{amount}} and {{amount}}")), section("b", { rule: { field: "amount", op: "truthy" } }, line("ZZ")));
    run(editor, writeField(editor.state, amount));
    const before = editor.state.doc.textContent;
    run(editor, writeField(editor.state, { ...amount, label: "Sum lent" }));
    const names = new Map(readDefinitions(plain(editor)).map(({ key, label }) => [key, label]));
    const shown = tokenDecorations(editor.state, false, names).find().map((one) => (one as unknown as { type: { attrs: Record<string, string> } }).type.attrs["data-label"]).filter(Boolean);
    expect(shown).toEqual(["Sum lent", "Sum lent"]);
    expect(editor.state.doc.textContent).toBe(before);
    expect(fieldUsedText(fieldPlaces(editor.state.doc, "amount"))).toBe("It stands in 2 places, in “ZZ a”. Its answer turns on “ZZ b”.");
  });

  it("is taken out of the words, the signatures and the rules, and nothing else goes", () => {
    const words = fc.array(fc.constantFrom("ZZ ", "{{amount}}", "{{other}}", "{{amount}} {{amount}}", " end"), { minLength: 1, maxLength: 6 });
    fc.assert(
      fc.property(fc.array(fc.record({ words, isRuled: fc.boolean() }), { minLength: 1, maxLength: 4 }), (all) => {
        const role = "For {{amount}} by {{other}}";
        const editor = open(...all.map(({ words: parts, isRuled }, i) => section("s" + i, isRuled ? { rule: { field: "amount", op: "truthy" } } : {}, line(parts.join("")), { type: "oakSignature", attrs: { role, fields: ["signature", "name"], purpose: null, place: null } })));
        run(editor, writeField(editor.state, { ...amount, key: "other" }));
        const kept = editor.state.doc.textContent.replaceAll("{{amount}}", "");
        run(editor, writeField(editor.state, amount));
        const before = plain(editor);
        run(editor, removeField(editor.state, "amount"));
        expect(editor.state.doc.textContent).toBe(kept);
        expect(textFieldKeys(plain(editor))).not.toContain("amount");
        expect(JSON.stringify(plain(editor))).not.toContain("{{amount}}");
        expect(readDefinitions(plain(editor)).map(({ key }) => key)).toEqual(["other"]);
        expect(findTemplateDocProblem(plain(editor))).toBeNull();
        editor.commands.undo();
        // Changes made at once are one step for Undo; whatever it takes back, the text is whole again.
        editor.commands.redo();
        expect(findTemplateDocProblem(before)).toBeNull();
        expect(editor.state.doc.textContent).toBe(kept);
      }),
      { numRuns: 40 },
    );
  });

  it("goes in a text without anything in it, and nowhere while no place is chosen in one with words", () => {
    const empty = open({ type: "paragraph" });
    expect(typingPlace(empty.state)).toBe("text");
    run(empty, writeField(empty.state, amount, { look: null }));
    expect(empty.state.doc.textContent).toBe("{{amount}}");
    expect(typingPlace(open(section("a", {}, line("ZZ"))).state)).toBe("none");
  });

  it("goes in under a heading that prints once, where the words for each person are", () => {
    const editor = open(section("head", { numbered: true }, line("ZZ APPOINTMENT")), section("body", { repeat: "directors", partOf: "head" }, line("ZZ words here.")));
    select(editor, "here");
    run(editor, editor.state.tr.setMeta(SECTION_VIEW, { chosen: "head" }));
    expect(typingPlace(editor.state)).toBe("text");
  });

  it("is not made of words with a field among them, or of two paragraphs", () => {
    const editor = open(section("a", {}, line("ZZ {{amount}} one"), line("two")));
    select(editor, "ZZ {{amount}}");
    expect(selectedWords(editor.state)).toBeNull();
    editor.commands.selectAll();
    expect(selectedWords(editor.state)).toBeNull();
  });

  it("guesses what words ask for", () => {
    expect(["S$1,200.50", "12", "5 January 2027", "ZZ Bank", ""].map(kindOfWords)).toEqual([{ type: "currency", usual: "1,200.50", before: "S$" }, { type: "number", usual: "12" }, { type: "date", usual: "2027-01-05" }, { type: "text", usual: "ZZ Bank" }, { type: "text" }]);
    // A date prints as it was written.
    expect(["5 Jan 2027", "5 jan 27", "5 January 2027", "5 May 2027", "5th January 2027"].map((words) => kindOfWords(words).look ?? 0)).toEqual([1, 1, 0, 0, 2]);
  });

  it("goes along with copied words, and asks when its name is taken for something else", () => {
    const words = (editor: Editor, from = 1, to = editor.state.doc.content.size - 1) => editor.state.doc.slice(from, to);
    const from = open(section("a", { rule: { field: "amount", op: "truthy" } }, line("ZZ {{amount}} here"), { type: "oakSignature", attrs: { role: "For {{amount}}", fields: ["name"], purpose: null, place: null } }));
    run(from, writeField(from.state, amount));
    const known = { words: new Map<string, TiptapNode>(), specs: [] };
    const paste = (here: Editor) => pasteWithFields(here.state, words(from, 0, from.state.doc.content.size), [amount, { key: "gone", label: "Gone", type: "text" }], known)!;
    const clean = open(section("b", {}, line("ZZ")));
    expect(paste(clean).clashes).toEqual([]);
    run(clean, paste(clean).put(clean.state, "one"));
    // Only what the words name comes along.
    expect(readDefinitions(plain(clean))).toEqual([amount]);
    expect(findTemplateDocProblem(plain(clean))).toBeNull();
    for (const typed of [false, true]) {
      const other = open(section("b", {}, line("ZZ {{amount}}")));
      if (!typed) run(other, writeField(other.state, { ...amount, type: "text" }));
      expect(paste(other).clashes.map(({ here, there }) => [here.type, there.type])).toEqual(typed ? [] : [["text", "currency"]]);
      if (typed) continue;
      const both = open(...plain(other).content!);
      run(both, writeField(both.state, { ...amount, type: "text" }));
      run(both, paste(both).put(both.state, "both"));
      expect(readDefinitions(plain(both))).toEqual([{ ...amount, type: "text" }, { ...amount, key: "amount_zz_a", label: "Amount (ZZ a)" }]);
      expect(JSON.stringify(plain(both)).match(/\{\{amount_zz_a\}\}/g)).toHaveLength(2);
      expect(JSON.stringify(plain(both))).toContain('"field":"amount_zz_a"');
      expect(findTemplateDocProblem(plain(both))).toBeNull();
      run(other, paste(other).put(other.state, "one"));
      expect(readDefinitions(plain(other))).toEqual([{ ...amount, type: "text" }]);
    }
    expect(pasteWithFields(clean.state, words(clean, 0, 0), [amount], known)).toBeNull();
  });

  it("needs a name no other field has, something to choose from, and a usual answer of its kind", () => {
    const at = { field: null, others: [amount], taken: new Set(["amount"]) };
    expect(readFieldForm(FORM, at)).toHaveProperty("problems.label");
    expect(readFieldForm({ ...FORM, label: " " }, at)).toHaveProperty("problems.label");
    expect(readFieldForm({ ...FORM, label: "ZZ", type: "choice" }, at)).toHaveProperty("problems.choices");
    expect(readFieldForm({ ...FORM, label: "ZZ", type: "number", usual: "many" }, at)).toHaveProperty("problems.usual");
    expect(readFieldForm({ ...FORM, label: "Amount!" }, at)).toEqual({ field: { key: "amount_2", label: "Amount!", type: "text" } });
    expect(readFieldForm({ ...FORM, label: "Shares", perPerson: true, usual: "3", needed: false }, at)).toEqual({ field: { key: "item.shares", label: "Shares", type: "text", optional: true } });
    // A new name leaves the key, and with it every answer.
    expect(readFieldForm({ ...FORM, label: "Sum lent" }, { ...at, field: amount })).toMatchObject({ field: { key: "amount", label: "Sum lent" } });
  });
});

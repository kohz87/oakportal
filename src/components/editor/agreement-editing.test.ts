import { Editor, type JSONContent } from "@tiptap/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AGREEMENT_TOKENS } from "@/lib/templates/agreement/agreement-tokens";
import { layoutWords } from "@/lib/templates/agreement/layout-words";
import { AGREEMENT_PARTS, type AgreementPrints } from "@/lib/templates/sections/agreement-attrs-schema";
import { findTemplateDocProblem } from "@/lib/templates/sections/find-template-doc-problem";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { OAK_AGREEMENT } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { AGREEMENT_PART_LABELS } from "@/lib/templates/agreement/agreement-part-labels";
import { AgreementNode } from "./agreement-node";
import { buildEditorExtensions } from "./editor-extensions";
import { insertAgreement } from "./insert-agreement";
import { readAgreementPrints } from "./read-agreement-prints";
import { selectedAgreement } from "./selected-agreement";
import { setAgreementPrints } from "./set-agreement-prints";

const para = (text: string): JSONContent => ({ type: "paragraph", content: [{ type: "text", text }] });
const cell = (text: string): TiptapNode => ({ type: "tableCell", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });
const FEES: AgreementPrints = {
  part: "fees",
  rows: [
    { part: "once", row: { type: "tableRow", content: [cell("ZZ Work"), cell("ZZ Amount")] } },
    { part: "service", row: { type: "tableRow", content: [cell("ZZ For: {{fee.serviceName}}."), cell("{{fee.chargeAmount}}")] } },
  ],
};
const open = (content: JSONContent[]) => new Editor({ element: null, extensions: buildEditorExtensions({ sections: true }), content: { type: "doc", content: [{ type: "oakSection", attrs: newSectionAttrs("a", "a", "on"), content }] } });
const inside = (editor: Editor) => (editor.getJSON().content![0]!.content ?? []).map((node) => node.type);

describe("what a letter prints from its agreement, in the editor", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each(AGREEMENT_PARTS)("the %s go in as one block, in the standard layout, and are selected", (part) => {
    const editor = open([para("ZZ")]);
    editor.view.dispatch(insertAgreement(editor.state, part));
    expect(selectedAgreement(editor.state)?.prints.part).toBe(part);
    expect(findTemplateDocProblem(editor.getJSON() as TiptapNode)).toBeNull();
    // Deleting takes the whole block; nothing of a table is left behind.
    editor.view.dispatch(editor.state.tr.deleteSelection());
    expect(inside(editor)).not.toContain(OAK_AGREEMENT);
    expect(JSON.stringify(editor.getJSON())).not.toContain("fee.");
  });

  it("a fee table has no cursor places inside, so half of it can't be deleted", () => {
    const editor = open([para("ZZ before"), { type: OAK_AGREEMENT, attrs: { prints: FEES } }, para("ZZ after")]);
    let at = -1;
    editor.state.doc.descendants((node, pos) => (node.type.name === OAK_AGREEMENT ? ((at = pos), false) : true));
    const block = editor.state.doc.nodeAt(at)!;
    expect([block.isAtom, block.nodeSize]).toEqual([true, 1]);
    // From the middle of the text before to the middle of the text after: the block goes as one piece.
    editor.view.dispatch(editor.state.tr.delete(at - 3, at + 4));
    expect(inside(editor)).toEqual(["paragraph"]);
  });

  it("its fixed words can be changed, and the places that are filled in stay", () => {
    const editor = open([{ type: OAK_AGREEMENT, attrs: { prints: FEES } }, para("ZZ")]);
    editor.commands.setNodeSelection(1);
    const words = () => layoutWords(selectedAgreement(editor.state)!.prints).words;
    const change = (index: number, text: string) => editor.view.dispatch(setAgreementPrints(editor.state, selectedAgreement(editor.state)!, layoutWords(selectedAgreement(editor.state)!.prints, { index, text }).prints));
    expect(words()).toEqual(["ZZ Work", "ZZ Amount", "ZZ For: ", "."]);
    change(2, "ZZ Service {{company.uen}} ");
    expect(words()).toEqual(["ZZ Work", "ZZ Amount", "ZZ Service company.uen ", "."]);
    change(1, "");
    expect(words()).toEqual(["ZZ Work", "ZZ Service company.uen ", "."]);
    const text = JSON.stringify(editor.getJSON());
    for (const token of ["{{fee.serviceName}}", "{{fee.chargeAmount}}"]) expect(text).toContain(token);
    expect(findTemplateDocProblem(editor.getJSON() as TiptapNode)).toBeNull();
  });

  it("tells a screen reader its name, which the page only draws", () => {
    const said: Record<string, string> = {};
    vi.stubGlobal("document", { createElement: () => ({ dataset: {}, setAttribute: (name: string, value: string) => void (said[name] = value) }) });
    const editor = open([{ type: OAK_AGREEMENT, attrs: { prints: FEES } }]);
    const view = AgreementNode.config.addNodeView!.call({ name: OAK_AGREEMENT } as never) as unknown as (props: object) => unknown;
    view({ node: editor.state.doc.nodeAt(1), editor });
    expect(said).toEqual({ role: "group", "aria-label": AGREEMENT_PART_LABELS.fees });
  });

  it("a pasted block is read only when it is whole", () => {
    expect(readAgreementPrints(JSON.stringify(FEES))).toEqual({ prints: FEES });
    for (const text of [null, "", "{", '{"part":"zz"}', JSON.stringify({ ...FEES, more: 1 })]) expect(readAgreementPrints(text)).toBe(false);
    // A layout with a field of somewhere else is refused with the template.
    const bad = { part: "fees", rows: [{ part: "service", row: { type: "tableRow", content: [cell("{{company.uen}}")] } }] };
    expect(findTemplateDocProblem({ type: "doc", content: [{ type: OAK_AGREEMENT, attrs: { prints: bad } }] })).not.toBeNull();
    expect(Object.keys(AGREEMENT_TOKENS)).not.toContain("company.uen");
  });
});

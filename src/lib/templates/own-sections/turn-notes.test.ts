import { describe, expect, it } from "vitest";
import type { ResolutionClause } from "@/lib/templates/resolutions/resolution-clause";
import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { turnIntoSections } from "./turn-into-sections";
import { turnNotes } from "./turn-notes";

const line = (text: string, size?: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text, ...(size ? { marks: [{ type: "textStyle", attrs: { fontSize: size, fontFamily: null } }] } : {}) }] });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const slot = (attrs: Partial<SectionAttrs>): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs("slot", "Place", "on"), repeat: "resolutions", ...attrs }, content: [line("{{resolution.heading}}"), line("{{resolution.wording}}")] });
const LIBRARY = new Map([["zz_bank", doc(line("ZZ bank"))]]);
const CLAUSES = new Map<string, ResolutionClause>([
  ["bank", { id: "bank", name: "ZZ Bank", reference: "zz_bank", doc: LIBRARY.get("zz_bank")!, placeholders: [] }],
  ["word", { id: "word", name: "ZZ Word", doc: doc(line("ZZ old size", "14pt")), placeholders: [{ fieldKind: "personField", key: "shares", label: "Number of shares" }] }],
]);
const rule = { field: "nominee", op: "equals" as const, value: "Yes" };
const notes = (stored: TiptapNode, items: ResolutionList["items"] | null) => {
  const list = items && { subject: "", items };
  const { doc: made } = turnIntoSections(stored, list, CLAUSES);
  return turnNotes({ stored, made, list, clauses: CLAUSES, library: LIBRARY, wasHtml: false });
};
const bank = { id: "a", kind: "PARTIAL" as const, heading: "BANK", partialId: "bank" };

describe("turnNotes", () => {
  it("says nothing of a template that is sections already, or of an empty one", () => {
    expect(notes(doc({ type: "oakSection", attrs: newSectionAttrs("a", "A", "on"), content: [line("ZZ")] }), null)).toEqual([]);
    expect(notes(doc({ type: "paragraph" }), null)).toEqual([]);
  });

  it("says in a line what became sections, and what is off", () => {
    expect(notes(doc(line("ZZ minutes"), slot({}), line("Dated {{resolution.date}}")), [bank, { ...bank, id: "b", heading: "SECOND", on: false }])).toEqual([
      "Its 2 resolutions are sections now.",
      "Its text outside sections is 2 sections of its own now: ZZ minutes and Date line.",
      "Off, as before: SECOND.",
    ]);
  });

  it("names a rule that what is off has lost, and a place that printed what was off", () => {
    expect(notes(doc(slot({ use: "off", rule })), [{ ...bank, on: false }]).at(-1)).toBe("What is off has lost its rule (on when Nominee is Yes). If you switch it on, set the rule again in its settings.");
    expect(notes(doc(slot({ use: "required", rule })), [{ ...bank, on: false }]).at(-1)).toBe("Prints differently: what is off printed all the same before, and does not any more.");
    // Those that are on keep it.
    expect(notes(doc(slot({ use: "off", rule })), [bank])).toEqual(["Its resolution is a section now."]);
  });

  it("names copied text with sizes from another time, and questions about people that lose their names", () => {
    const all = notes(doc(slot({})), [{ id: "w", kind: "PARTIAL", heading: "SHARES", partialId: "word" }]);
    expect(all).toContain("Prints differently: lines with a size of their own in SHARES may stand closer or wider.");
    expect(all).toContain("The questions about each person in SHARES go by their field names now.");
  });
});

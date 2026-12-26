import { describe, expect, it } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { findLostRefs } from "./find-lost-refs";
import { outlinePieces } from "./outline-pieces";
import { piecePreview } from "./piece-preview";

describe("the parts a template offers for a new one", () => {
  const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
  const ref = (sectionId: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text: "See " }, { type: "oakRef", attrs: { sectionId } }] });
  const section = (id: string, title: string, blocks: TiptapNode[], attrs: Partial<SectionAttrs> = {}): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, title, "on"), ...attrs }, content: blocks });
  const clauses = new Map<string, TiptapNode>([["filing", { type: "doc", content: [line("File with ACRA on {{filingDate}}"), line("{{> small-print}}")] }], ["small-print", { type: "doc", content: [line("Small")] }], ["blank", { type: "doc", content: [{ type: "paragraph" }] }]]);
  const outline = (content: TiptapNode[], placeholders: unknown = []) => outlinePieces({ name: "ZZ UX TEST Notice", doc: { type: "doc", content }, placeholders, clauses, clauseLabel: (name) => "Label " + name });

  it("offers a template without sections whole, under its own name, for copying only", () => {
    expect(outline([line("Dear {{company.name}}, meet at {{venue}}"), line("ZZ")], [{ key: "venue", valueType: "choice", options: ["Office"] }])).toEqual([
      {
        index: 0, title: "ZZ UX TEST Notice", preview: expect.stringMatching(/^Dear .*, meet at venue$/), clause: null, holds: [], problem: null,
        shareProblem: "Only a section can go to the library, so this text is copied.", refs: [],
        fields: [{ key: "venue", label: "Venue", type: "choice", choices: [{ value: "Office", label: "Office" }], source: "set" }],
      },
    ]);
    expect(outline([{ type: "paragraph" }])).toEqual([]);
  });

  it("offers every section and the text between them, not the blank lines", () => {
    const pieces = outline([section("a", "Opening", [line("ZZ")]), { type: "paragraph" }, section("b", "", [line("ZZ")]), line("Loose")]);
    expect(pieces.map((piece) => [piece.index, piece.title])).toEqual([[0, "Opening"], [2, "Untitled section"], [3, "Main text"]]);
  });

  it("marks a standard clause, shows its wording, asks its questions and says what stays linked in a copy", () => {
    const [piece] = outline([section("a", "Filing", [line("{{> filing}}")])], [{ key: "filingDate", valueType: "date" }]);
    expect(piece).toMatchObject({ clause: "Label filing", preview: "File with ACRA on filing date", holds: ["Label small-print"], problem: null, shareProblem: null });
    expect(piece!.fields.map((field) => [field.key, field.type])).toEqual([["filingDate", "date"]]);
  });

  it("asks the question a rule tests, but not for a required section or a value from the record", () => {
    const rule = (field: string) => ({ rule: { field, op: "truthy" } as const });
    const fields = (attrs: Partial<SectionAttrs>) => outline([section("a", "ZZ", [line("ZZ")], attrs)])[0]!.fields.map((field) => field.key);
    expect(fields(rule("nominee"))).toEqual(["nominee"]);
    expect(fields({ ...rule("nominee"), use: "required" })).toEqual([]);
    expect(fields(rule("company.status"))).toEqual([]);
  });

  it("asks nothing for what a repeated section's own list fills: a director, a shareholder, a contact, a resolution", () => {
    const fields = (repeat: SectionAttrs["repeat"], text: string) => outline([section("a", "ZZ", [line(text)], { repeat })])[0]!.fields.map((field) => field.key);
    expect(fields("directors", "{{director.name}} {{item.shares}} {{venue}}")).toEqual(["venue"]);
    expect(fields("shareholders", "{{shareholder.name}}")).toEqual([]);
    expect(fields("contacts", "{{contact.name}}")).toEqual([]);
    expect(fields("resolutions", "{{resolution.heading}} {{resolution.wording}}")).toEqual(["resolution.items"]);
    expect(fields(null, "{{director.name}}")).toEqual(["director.name"]);
  });

  it("says why a part cannot be used, or not shared", () => {
    const [gone, blank, open, refers, empty] = outline([
      section("a", "Gone", [line("{{> nowhere}}")]), section("b", "Blank", [line("{{> blank}}")]), section("c", "Open", [line("{{#each officers as officer}}")]),
      section("d", "Refers", [ref("a"), ref("old"), ref("a")]), section("e", "Empty", [{ type: "paragraph" }]),
    ]);
    expect(gone!.problem).toBe("It uses the standard clause “nowhere”, which can't be found.");
    expect(blank!.problem).toBe("Its standard clause has no text.");
    expect(open!.problem).toContain("does not end");
    expect(refers).toMatchObject({ problem: null, shareProblem: "It refers to another section or holds the agreement, which a section in the library can't do, so it is copied.", refs: [{ index: 0, title: "Gone" }, { index: null, title: "a deleted section" }] });
    expect(empty!.shareProblem).toBe("It has no text to share, so it is copied.");
    // A signature block can go to the library, since 26 Dec 2026.
    expect(outline([section("a", "Signed", [line("ZZ"), { type: "oakSignature", attrs: { role: "Director", fields: ["signature", "name"] } }])])[0]!.shareProblem).toBeNull();
    const [strange] = outline([{ type: "video", content: [line("ZZ")] }]);
    expect(strange!.problem).toBe("It holds something the editor can't show, so it can't be copied.");
  });

  it("lists the references that lose their section, and none whose section is picked too", () => {
    const pieces = outline([section("a", "One", [ref("b"), ref("old")]), section("b", "Two", [line("ZZ")])]);
    const sources = ["t1", "t2"].map((id) => ({ id, name: id, version: 1, word: false, active: true, pieces }));
    const pick = (templateId: string, piece: number) => ({ templateId, piece, mode: "own" as const });
    // The section of the same place in another template is not the one referred to.
    expect(findLostRefs(sources, [pick("t1", 0), pick("t2", 1)])).toEqual(["“One” refers to “Two”, which is not picked.", "“One” refers to a deleted section."]);
    expect(findLostRefs(sources, [pick("t1", 0), pick("t1", 1)])).toEqual(["“One” refers to a deleted section."]);
  });

  it("cuts a long start at a word", () => {
    // The heading is the name above the preview already; a part with only a place to sign says so.
    expect(piecePreview([line("Opening"), line("Resolved that")], "Opening")).toBe("Resolved that");
    expect(piecePreview([line("Opening")], "Opening")).toBe("Opening");
    expect(piecePreview([line("Signed"), { type: "oakSignature", attrs: { role: "Director", fields: ["signature"] } }], "Signed")).toBe("A signature block");
    const preview = piecePreview([line("{{#each officers as officer}}"), line("That the Company enter into a nominee director agreement with the new director today")]);
    expect(preview).toBe("That the Company enter into a nominee director agreement…");
    expect(piecePreview([])).toBe("");
  });
});

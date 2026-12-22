import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { wholeBlocks } from "../../../../tests/helpers/template-doc-arbitraries";
import { prepareDocumentBody } from "@/server/generation/prepare-document-body";
import { renderTemplateBody } from "../render-template-body";
import { newSectionAttrs } from "../sections/new-section-attrs";
import type { SectionAttrs } from "../sections/oak-node-schemas";
import type { TiptapNode } from "../tiptap-types";
import { clauseLabel } from "./clause-label";
import { findDeadRefs } from "./find-dead-refs";

const DATA = { company: { name: "ZZ Co." }, officers: [{ name: "ZZ A" }, { name: "ZZ B" }], "meeting.date": "1 Dec 2026" };
const CLAUSE: TiptapNode = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Shared by {{company.name}}" }] }] };
const text = (value: string): TiptapNode => ({ type: "text", text: value });
const para = (...content: TiptapNode[]): TiptapNode => ({ type: "paragraph", content });
const heading = (value: string, textAlign: string | null = null): TiptapNode => ({ type: "heading", attrs: { level: 2, textAlign }, content: [text(value)] });
const list = (...items: TiptapNode[][]): TiptapNode => ({ type: "orderedList", attrs: { start: 7 }, content: items.map((content) => ({ type: "listItem", content })) });
const ref = (sectionId: string): TiptapNode => ({ type: "oakRef", attrs: { sectionId } });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const section = (id: string, content: TiptapNode[], attrs: Partial<SectionAttrs> = {}): TiptapNode => ({
  type: "oakSection",
  attrs: { ...newSectionAttrs(id, "Part " + id, "on"), numbered: true, ...attrs },
  content,
});
const print = (node: TiptapNode, person: Record<string, boolean> = {}) => renderTemplateBody(node, DATA, new Map([["clause", CLAUSE]]), "preview", { person });
const words = (html: string) => html.replace(/&nbsp;/g, " ").replace(/<\/(p|h\d|li)>/g, "\n").replace(/<[^>]*>/g, "").split("\n").map((line) => line.trim()).filter(Boolean);
// The numbers that are printed, in order. Nothing else in these documents has a fixed space after it.
const numbersIn = (html: string) => [...html.matchAll(/>([^<>&]*)&nbsp;/g)].map((match) => match[1] ?? "");

const clauses = fc.array(fc.integer({ min: 0, max: 3 }), { minLength: 1, maxLength: 4 }).map((inner) =>
  list(...inner.map((count) => [para(text("ZZ clause")), ...(count > 0 ? [list(...Array.from({ length: count }, () => [para(text("ZZ sub"))]))] : [])])),
);
const blocks = fc.array(fc.oneof({ weight: 1, arbitrary: wholeBlocks }, { weight: 2, arbitrary: clauses.map((one) => [one]) }), { maxLength: 3 }).map((many) => many.flat());

describe("numbers of a document", () => {
  it("gives every place in a list its own label", () => {
    for (const depth of [0, 1, 2, 3, 4]) {
      expect(new Set(Array.from({ length: 1000 }, (_, i) => clauseLabel("4", depth, i + 1))).size).toBe(1000);
    }
    expect([1, 26, 27, 703].map((n) => clauseLabel("4", 1, n))).toEqual(["(a)", "(z)", "(aa)", "(aaa)"]);
    expect([4, 9, 14, 40].map((n) => clauseLabel("4", 2, n))).toEqual(["(iv)", "(ix)", "(xiv)", "(xl)"]);
    expect([clauseLabel("4", 0, 12), clauseLabel("4", 3, 2)]).toEqual(["4.12", "(B)"]);
  });

  it("for any mix of sections, numbers run without gaps, every reference shows its target's number, and one to a section that is off is found", () => {
    const part = fc.record({ on: fc.boolean(), numbered: fc.boolean(), title: fc.boolean(), body: blocks });
    fc.assert(
      fc.property(fc.array(part, { minLength: 1, maxLength: 6 }), (parts) => {
        const ids = parts.map((_, i) => "s" + i);
        const sections = parts.map(({ numbered, title, body }, i) => section("s" + i, [...(title ? [heading("ZZ TITLE " + i)] : [para(text("ZZ TITLE " + i))]), ...body], { numbered }));
        const refs = para(...ids.flatMap((id) => [text("|"), ref(id)]));
        const html = print(doc(...sections, refs), Object.fromEntries(parts.map(({ on }, i) => ["s" + i, on])));
        let count = 0;
        const expected = parts.map(({ on, numbered }, i) => (!on ? "[section not used: Part s" + i + "]" : numbered ? String(++count) : "Part s" + i));
        expect((words(html).at(-1) ?? "").split("|").slice(1)).toEqual(expected);
        // Section numbers run 1, 2, 3; clauses of each run .1, .2, .3, and letters start again under each clause.
        const seen = numbersIn(html);
        expect(seen.filter((label) => /^\d+$/.test(label))).toEqual(Array.from({ length: count }, (_, i) => String(i + 1)));
        const last = new Map<string, number>();
        let letter = 0;
        for (const label of seen) {
          const [, own, n] = /^(\d+)\.(\d+)$/.exec(label) ?? [];
          if (own) {
            expect(Number(n)).toBe((last.get(own) ?? 0) + 1);
            last.set(own, Number(n));
            letter = 0;
          } else if (label.startsWith("(")) expect(label).toBe(clauseLabel("", 1, ++letter));
        }
        expect(findDeadRefs(html)).toEqual(parts.flatMap(({ on }, i) => (on ? [] : ["section not used: Part s" + i])));
        // What the editor's save does to the text keeps the numbers, their places and the page breaks.
        const saved = prepareDocumentBody(html);
        expect(saved.match(/style="[^"]*"/g)).toEqual(html.match(/style="[^"]*"/g));
        expect(findDeadRefs(saved)).toEqual(findDeadRefs(html));
      }),
      { numRuns: 400 },
    );
  });

  it("numbers a heading, its clauses and what is in them, going on after a break in the list", () => {
    const html = print(
      doc(
        section("a", [heading("Fees"), list([para(text("One")), list([para(text("Sub one"))], [para(text("Sub two"))]), para(text("More of one"))]), para(text("Between")), list([para(text("Two"))])]),
        section("b", [list([para(text("Only clauses, see ")), para(ref("a"))])]),
        section("c", [heading("Centred", "center")]),
        section("d", [{ type: "horizontalRule" }]),
        section("e", [para(text("After a section with no place for a number"))]),
      ),
    );
    expect(words(html)).toEqual(["1 Fees", "1.1 One", "(a) Sub one", "(b) Sub two", "More of one", "Between", "1.2 Two", "2.1 Only clauses, see", "1", "3 Centred", "4 After a section with no place for a number"]);
    expect(html).toContain('<p style="margin-left:72pt;text-indent:-36pt"><span style="display:inline-block;min-width:36pt;text-indent:0">(a)&nbsp;</span>Sub one</p>');
    expect(html).toContain('<p style="margin-left:36pt">More of one</p>');
    expect(html).toContain('<h2 style="text-align:center">3&nbsp;Centred</h2>');
    expect(html).not.toContain("<ol");
  });

  it("counts each time a repeat or a shared clause prints a line", () => {
    const line = (value: string) => para(text(value));
    const html = print(doc(section("a", [heading("People"), line("{{#each officers as officer}}"), list([line("{{officer.name}}")]), line("{{/each}}")]), section("b", [line("{{> clause}}"), line("{{> clause}}")])));
    expect(words(html)).toEqual(["1 People", "1.1 ZZ A", "1.2 ZZ B", "2 Shared by ZZ Co.", "Shared by ZZ Co."]);
  });

  it("starts a page before the first line of a section, also when that is a clause or a table, and leaves the stored text alone", () => {
    const parts = doc(section("a", [list([para(text("ZZ"))])], { pageBreakBefore: true }), section("b", [{ type: "table", content: [] }], { numbered: false, pageBreakBefore: true }));
    const html = print(parts);
    expect(html).toContain('<p style="margin-left:36pt;text-indent:-36pt;break-before:page">');
    expect(html).toContain('<table class="tpl-table" style="break-before:page">');
    const source = renderTemplateBody(parts, DATA, new Map(), "source");
    expect(source).toContain("<ol");
    expect(source).not.toMatch(/break-before|1\.1/);
  });

  it("finds a dead reference after a person's save, and not once its words are gone", () => {
    const printed = print(doc(section("a", [para(text("See "), ref("b"), text(" and "), ref("gone"))]), section("b", [para(text("x"))], { title: "Fees & <Terms>" })), { b: false });
    expect(findDeadRefs(prepareDocumentBody(printed))).toEqual(["section not used: Fees & <Terms>", "deleted section"]);
    expect(findDeadRefs("<p>See clause 4</p>")).toEqual([]);
  });
});

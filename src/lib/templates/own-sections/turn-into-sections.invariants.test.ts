import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { anyBlocks, wholeBlocks } from "../../../../tests/helpers/template-doc-arbitraries";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { composeResolutions } from "@/lib/templates/resolutions/compose-resolutions";
import { isResolutionSection } from "@/lib/templates/resolutions/is-resolution-section";
import { numberCopies } from "@/lib/templates/resolutions/number-copies";
import type { ResolutionClause } from "@/lib/templates/resolutions/resolution-clause";
import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { listPieces } from "@/lib/templates/sections/list-pieces";
import { listSections } from "@/lib/templates/sections/list-sections";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { turnIntoSections } from "./turn-into-sections";

const DATA = { today: "26 Dec 2026", company: { name: "ZZ <Co>.", directors: "ZZ A" }, officers: [{ name: "ZZ A" }, { name: "ZZ B" }], "meeting.date": "1 Dec 2026", "custom.bank": "ZZ Bank", "custom.r2_bank": "ZZ Second bank", nominee: "Yes" };
const line = (text: string, ...marks: { type: string; attrs?: Record<string, unknown> }[]): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text, ...(marks.length ? { marks } : {}) }] });
const blank: TiptapNode = { type: "paragraph" };
const doc = (content: TiptapNode[], attrs?: Record<string, unknown>): TiptapNode => ({ type: "doc", ...(attrs ? { attrs } : {}), content });
const section = (id: string, content: TiptapNode[], attrs: Partial<SectionAttrs> = {}): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "Part " + id, "required"), ...attrs }, content });
const big = { type: "textStyle", attrs: { fontSize: "14pt", fontFamily: null } };

// The library: plain wording, one with a question, one that names another, one with sizes from before fonts could be chosen, one with new ones, and one that was a Word file with a list and a condition.
const LIBRARY: Record<string, TiptapNode> = {
  zz_plain: doc([line("ZZ RESOLVED THAT it be so."), blank, line("ZZ and so.")]),
  zz_bank: doc([line("that an account be opened with {{custom.bank}} for {{company.name}}")]),
  zz_outer: doc([line("ZZ before"), line("{{> zz_plain}}"), line("{{#each officers as officer}}"), line("{{officer.name}}"), line("{{/each}}")]),
  zz_kept: doc([line("ZZ old size", big)]),
  zz_now: doc([line("ZZ new size", big)], { letter: "now" }),
};
const CLAUSES = new Map<string, ResolutionClause>([
  ...Object.entries(LIBRARY).map(([name, text]): [string, ResolutionClause] => [name, { id: name, name: "ZZ " + name, reference: name, doc: text, placeholders: [{ key: "custom.bank", valueType: "choice" }] }]),
  ["word", { id: "word", name: "ZZ word", placeholders: [], doc: doc([line("ZZ of {{custom.bank}}"), section("c1", [line("{{director.name}}")], { repeat: "directors" }), section("c2", [line("ZZ if nominee")], { use: "off", rule: { field: "nominee", op: "equals", value: "Yes" } }), line("ZZ after")]) }],
]);

const slot = (attrs: Partial<SectionAttrs>, content: TiptapNode[]) => section("slot", content, { repeat: "resolutions", numbered: true, ...attrs });
// A place that is always on and has a rule too is left out: a document printed even the resolutions somebody switched off there, and as sections they are off.
const slots = fc.tuple(
  fc.record({ use: fc.constantFrom("required" as const, "on" as const, "off" as const), numberStop: fc.boolean(), pageBreakBefore: fc.boolean(), rule: fc.constantFrom(null, { field: "nominee", op: "equals" as const, value: "Yes" }, { field: "nominee", op: "equals" as const, value: "No" }) }),
  fc.constantFrom([line("{{resolution.heading}}"), blank, line("{{resolution.wording}}")], [line("ZZ {{resolution.heading}}: {{resolution.wording}}")], [line("{{resolution.heading}}")], [line("{{resolution.wording}}"), line("ZZ so resolved.")]),
).map(([attrs, content]) => slot(attrs.use === "required" ? { ...attrs, rule: null } : attrs, [...content]));
const subject = section("subject", [line("{{resolution.subjectLine}}"), blank], { use: "off", rule: { field: "resolution.subjectLine", op: "truthy" } });
const ordinary = fc.tuple(wholeBlocks, fc.record({ use: fc.constantFrom("required" as const, "on" as const, "off" as const), numbered: fc.boolean(), pageBreakBefore: fc.boolean(), repeat: fc.constantFrom(null, null, "directors" as const, "officers" as const) })).filter(([blocks]) => blocks.length > 0);
const parts = fc.array(fc.oneof(wholeBlocks, fc.constant([blank]), fc.constant([blank, blank]), ordinary, slots.map((one) => [one]), fc.constant([subject])), { maxLength: 6 }).map((all) =>
  all.flatMap((one, at): TiptapNode[] => (Array.isArray(one[0]) ? [section("own" + at, one[0] as TiptapNode[], one[1] as Partial<SectionAttrs>)] : (one as TiptapNode[]))),
);
const items = fc.array(fc.oneof(fc.record({ kind: fc.constant("CUSTOM" as const), body: fc.constantFrom("ZZ own words", "one\n\ntwo\nthree {{custom.bank}}", " ") }), fc.record({ kind: fc.constant("PARTIAL" as const), partialId: fc.constantFrom(...CLAUSES.keys()) })), { maxLength: 6 });
const lists = fc.tuple(items, fc.array(fc.tuple(fc.constantFrom("", "ZZ HEADING", "ZZ {{company.name}}"), fc.boolean()), { minLength: 6, maxLength: 6 }), fc.constantFrom("", "ZZ Subject")).map(([all, more, line]): ResolutionList => ({
  subject: line,
  items: numberCopies(all.map((one, at) => ({ ...one, id: "item-" + (at + 1), heading: more[at]![0], ...(more[at]![1] ? {} : { on: false as const }) }))),
}));

const print = (text: TiptapNode, own: ReadonlyMap<string, TiptapNode> = new Map(), off: readonly string[] = []) => {
  const used = new Map(own);
  const waiting = [text, ...own.values()].flatMap(templatePartialKeys);
  for (let key = waiting.pop(); key; key = waiting.pop()) {
    if (used.has(key) || !LIBRARY[key]) continue;
    used.set(key, LIBRARY[key]);
    waiting.push(...templatePartialKeys(LIBRARY[key]));
  }
  return renderTemplateHtml({ contentJson: text, data: DATA, partials: [...used].map(([name, contentJson]) => ({ name, contentJson })), ticks: { person: Object.fromEntries(off.map((id) => [id, false])) }, namesBlanks: true });
};
const before = (text: TiptapNode, list: ResolutionList | null) => {
  if (!list) return print(text);
  const made = composeResolutions(text, list, CLAUSES);
  return print(made.doc, made.partials, made.off);
};

describe("a template whose text is turned into sections", () => {
  it("prints the same paper, whatever its text and the resolutions it started with", () => {
    let turned = 0;
    fc.assert(
      fc.property(parts, fc.option(lists), fc.constantFrom(undefined, { letter: "now" }, { letter: "kept" }), (content, list, attrs) => {
        // Only a text with a size of its own has the mark that says how sizes print (stamp-letter.ts).
        const given = doc(attrs ? [line("ZZ of a size", big), ...content] : content, attrs);
        // The one thing that can't stay: text with sizes from before fonts could be chosen, copied into a template with the rule of today, or the other way round.
        const copied = (list?.items ?? []).flatMap((item) => (item.kind === "PARTIAL" && (item.copy || item.partialId === "word") ? [item.partialId] : []));
        if (copied.some((id) => id === (attrs?.letter === "kept" ? "zz_now" : "zz_kept"))) return;
        const { doc: made } = turnIntoSections(given, list, CLAUSES);
        expect(print(made)).toBe(before(given, list));
        if (listSections(made).length > listSections(given).length) turned += 1;
      }),
      { numRuns: 1500 },
    );
    expect(turned).toBeGreaterThan(700);
  });

  it("is sections and nothing else, each with an id of its own, the same ones each time, and turning it again changes nothing", () => {
    fc.assert(
      fc.property(fc.oneof(parts, anyBlocks), lists, (content, list) => {
        const given = doc(content);
        const { doc: made } = turnIntoSections(given, list, CLAUSES);
        const ids = listSections(made).map(({ attrs }) => attrs.id);
        const words = listPieces(made).some(({ section: one }) => !one);
        expect(words && ids.length > 0).toBe(false);
        // Two of the test's own parts can have one id; none that was made has another's.
        const made_ = ids.filter((id) => /^(resolution\d*|text)_/.test(id));
        expect(new Set(made_).size).toBe(made_.length);
        expect(ids.some(isResolutionSection)).toBe(false);
        expect(turnIntoSections(given, list, CLAUSES).doc).toEqual(made);
        expect(turnIntoSections(made, null, CLAUSES).doc).toBe(made);
      }),
      { numRuns: 400 },
    );
  });

  it("follows the library where it can, copies what has questions of its own, and shows what is off and what is gone", () => {
    const list: ResolutionList = {
      subject: "",
      items: [
        { id: "a", kind: "PARTIAL", heading: "ZZ BANK", partialId: "zz_bank" },
        { id: "b", kind: "PARTIAL", heading: "ZZ SECOND", partialId: "zz_bank", copy: 2 },
        { id: "c", kind: "CUSTOM", heading: "", body: "ZZ typed", on: false },
        { id: "d", kind: "PARTIAL", heading: "ZZ GONE", partialId: "nowhere" },
      ],
    };
    const { doc: made, placeholders } = turnIntoSections(doc([line("ZZ {{company.name}} minutes"), slot({}, [line("{{resolution.heading}}"), line("{{resolution.wording}}")]), subject]), list, CLAUSES);
    expect(listSections(made).map(({ attrs, content }) => [attrs.id, attrs.title, attrs.use, attrs.numbered, content!.map((one) => one.content?.[0]?.text)])).toEqual([
      ["text_1", "ZZ Company name minutes", "required", false, ["ZZ {{company.name}} minutes"]],
      ["resolution_a", "ZZ BANK", "on", true, ["ZZ BANK", "{{> zz_bank}}"]],
      ["resolution_b", "ZZ SECOND", "on", true, ["ZZ SECOND", "that an account be opened with {{custom.r2_bank}} for {{company.name}}"]],
      ["resolution_c", "Resolution", "off", true, [undefined, "ZZ typed"]],
      ["resolution_d", "ZZ GONE", "on", true, ["ZZ GONE", "{{> missing-section}}"]],
    ]);
    expect(placeholders).toContainEqual({ key: "custom.r2_bank", valueType: "choice", label: "Bank (2)" });
  });

  it("an empty template stays empty", () => {
    for (const empty of [doc([]), doc([blank]), doc([blank, blank])]) expect(turnIntoSections(empty, null, CLAUSES).doc).toBe(empty);
  });
});

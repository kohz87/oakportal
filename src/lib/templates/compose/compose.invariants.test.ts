import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { anyBlocks, wholeBlocks } from "../../../../tests/helpers/template-doc-arbitraries";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { FIELD_TYPES, OPTION_TYPES } from "@/lib/templates/fields/field-spec";
import { parseFieldChoices } from "@/lib/templates/fields/parse-field-choices";
import { clauseLine } from "@/lib/templates/clause-line";
import { clausesWithin } from "@/lib/templates/clauses-within";
import { expandClauses } from "@/lib/templates/expand-clauses";
import { renderTemplateBody } from "@/lib/templates/render-template-body";
import { listRefs } from "@/lib/templates/sections/list-refs";
import { listSections } from "@/lib/templates/sections/list-sections";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { sectionedDocSchema } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { prepareTemplateWrite } from "@/server/templates/prepare-template-write";
import { buildComposedDoc, type ComposedPart } from "./build-composed-doc";
import type { ComposePiece, ComposeSource } from "./compose-types";
import { mergeQuestions } from "./merge-questions";
import { outlinePieces } from "./outline-pieces";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, blocks: TiptapNode[], title = "Part " + id): TiptapNode => ({ type: "oakSection", attrs: newSectionAttrs(id, title, "on"), content: blocks });
const DATA = { company: { name: "ZZ UX TEST Kopi" }, meeting: { date: "1 Jan" }, officers: [{ name: "ZZ One" }, { name: "ZZ Two" }] };
const CLAUSES = new Map<string, TiptapNode>([
  ["clause", { type: "doc", content: [line("Clause for {{nominee}}"), line("{{> inner}}")] }],
  ["inner", { type: "doc", content: [line("Inner {{meeting.date}}"), line("{{> clause}}")] }],
]);
const print = (doc: TiptapNode, clauses = CLAUSES) => renderTemplateBody(doc, DATA, clauses, "preview");
// Counts through the very ids the parts use, so clashes are tried every time.
const counter = () => {
  let n = 0;
  return () => "abcdefgh"[n++] ?? "n" + n;
};

describe("a template made from sections", () => {
  // Parts of two templates that use the same few ids, with references inside a template, to a section not picked, and to nothing.
  const parts: fc.Arbitrary<(ComposedPart & { refs: string[] })[]> = fc
    .uniqueArray(fc.record({ source: fc.constantFrom("t1", "t2"), id: fc.constantFrom("a", "b", "c", "d"), loose: fc.boolean(), refs: fc.array(fc.constantFrom("a", "b", "c", "d", "gone"), { maxLength: 3 }) }), { selector: (one) => one.source + one.id, minLength: 1, maxLength: 8 })
    .map((list) => list.map(({ source, id, loose, refs }) => ({ source, refs, title: "ZZ", attrs: loose ? null : newSectionAttrs(id, source + id, "on"), blocks: refs.map((sectionId): TiptapNode => ({ type: "paragraph", content: [{ type: "oakRef", attrs: { sectionId } }] })) })));

  it("keeps the order, gives every section an id of its own, and a reference finds its own template's section or none", () => {
    fc.assert(fc.property(parts, (list) => {
      const doc = buildComposedDoc(list, counter());
      expect(sectionedDocSchema.safeParse(doc).success).toBe(true);
      const sections = listSections(doc);
      expect(sections.map((one) => one.attrs.title)).toEqual(list.map((part) => part.attrs?.title ?? "ZZ"));
      const old = new Set(list.flatMap((part) => [...(part.attrs ? [part.attrs.id] : []), ...part.refs]));
      expect(sections.filter((one) => old.has(one.attrs.id))).toEqual([]);
      list.forEach((part, at) => {
        const found = listRefs(sections[at]!).map((id) => sections.findIndex((one) => one.attrs.id === id));
        expect(found).toEqual(part.refs.map((id) => list.findIndex((other) => other.source === part.source && other.attrs?.id === id)));
      });
    }), { numRuns: 400 });
  });

  it("prints each part as its own template prints it, whether the part is an own copy or a clause", () => {
    // Without the circle: a copy of a clause that holds itself goes round once more before the loop is marked.
    const clauses = new Map([...CLAUSES, ["inner", { type: "doc", content: [line("Inner {{meeting.date}}")] }]]);
    fc.assert(fc.property(fc.array(wholeBlocks, { minLength: 1, maxLength: 4 }), fc.boolean(), (list, own) => {
      const doc = buildComposedDoc(list.map((blocks, i) => ({ source: "t" + (i % 2), attrs: null, title: "ZZ", blocks: own ? expandClauses(blocks, new Map([["clause", clauses.get("clause")!]])) : blocks })), counter());
      // A part that prints nothing (a repeat over nobody) leaves no line of its own.
      expect(print(doc, clauses)).toBe(list.map((blocks) => print({ type: "doc", content: blocks }, clauses)).filter((html) => html !== "").join("\n"));
    }), { numRuns: 300 });
  });

  it("making a section a standard clause changes nothing its template prints or asks", () => {
    fc.assert(fc.property(fc.array(wholeBlocks, { minLength: 1, maxLength: 4 }), fc.nat(3), (list, pick) => {
      const at = pick % list.length;
      const before = { type: "doc", content: list.map((blocks, i) => section("s" + i, blocks)) };
      const after = { type: "doc", content: list.map((blocks, i) => section("s" + i, i === at ? [clauseLine("shared")] : blocks)) };
      const clauses = new Map([...CLAUSES, ["shared", { type: "doc", content: list[at]! }]]);
      expect(print(after, clauses)).toBe(print(before));
      expect(prepareTemplateWrite(after, clauses).placeholders).toEqual(prepareTemplateWrite(before, CLAUSES).placeholders);
    }), { numRuns: 300 });
  });

  it("any text at all can be outlined, and a part offered without a problem can be saved", () => {
    fc.assert(fc.property(anyBlocks, anyBlocks, (loose, inside) => {
      const doc = { type: "doc", content: [...loose, section("a", inside)] };
      for (const piece of outlinePieces({ name: "ZZ", doc, placeholders: [], clauses: CLAUSES, clauseLabel: (name) => name })) {
        if (piece.problem === null) expect(sectionedDocSchema.safeParse(buildComposedDoc([{ source: "t", attrs: null, title: piece.title, blocks: piece.index === 0 ? loose : inside }], counter())).success).toBe(true);
      }
    }), { numRuns: 200 });
  });
});

describe("the questions of picked sections", () => {
  const spec: fc.Arbitrary<FieldSpec> = fc.record({ key: fc.constantFrom("bank", "venue", "constructor"), type: fc.constantFrom(...FIELD_TYPES), choices: fc.constantFrom<FieldSpec["choices"]>([], [{ value: "A", label: "A" }], [{ value: "A", label: "First" }], [{ value: "B", label: "B" }, { value: "A", label: "A" }]), source: fc.constantFrom("set", "stored", "inferred") }).map((one) => ({ ...one, label: one.key }));
  const sourcesOf = (lists: FieldSpec[][]): ComposeSource[] => lists.map((fields, i) => ({ id: "t" + i, name: "ZZ " + i, version: 1, word: false, active: true, pieces: [{ index: 0, title: "ZZ", preview: "", clause: null, holds: [], problem: null, shareProblem: null, refs: [], fields } satisfies ComposePiece] }));
  const picksOf = (sources: ComposeSource[]) => sources.map(({ id }) => ({ templateId: id, piece: 0, mode: "own" as const }));

  it("a question asked in different ways stays open until one of those ways is chosen, and then has exactly that type", () => {
    fc.assert(fc.property(fc.array(fc.uniqueArray(spec, { selector: (one) => one.key, maxLength: 3 }), { minLength: 1, maxLength: 4 }), fc.nat(5), (lists, choice) => {
      const sources = sourcesOf(lists);
      const picks = picksOf(sources);
      const way = (one: FieldSpec) => JSON.stringify([one.type, one.choices.map((option) => option.value + "\n" + option.label).sort()]);
      const clash = [...new Set(lists.flat().map((one) => one.key))].filter((key) => new Set(lists.flat().filter((one) => one.key === key).map(way)).size > 1);
      const first = mergeQuestions(sources, picks, new Map([["bank", "nowhere"]]));
      expect(first.open.map((one) => one.key).sort()).toEqual([...clash].sort());
      const chosen = new Map(first.conflicts.map((one) => [one.key, one.ways[choice % one.ways.length]!.templateIds.at(-1)!]));
      for (const order of [picks, [...picks].reverse()]) {
        const { open, settings } = mergeQuestions(sources, order, chosen);
        expect(open).toEqual([]);
        for (const key of clash) {
          const wanted = lists[Number(chosen.get(key)!.slice(1))]!.find((one) => one.key === key)!;
          expect(settings.find((one) => one.key === key)?.valueType).toBe(wanted.type);
          if (OPTION_TYPES.includes(wanted.type)) expect(parseFieldChoices(settings.find((one) => one.key === key)?.options)).toEqual(expect.arrayContaining(wanted.choices));
        }
      }
    }), { numRuns: 400 });
  });
});

describe("clauses inside clauses", () => {
  it("are found however deep, also when they go round in a circle", () => {
    const keysOf = new Map([["a", ["b"]], ["b", ["c", "a"]], ["other", ["a"]]]);
    expect([...clausesWithin(["a"], keysOf)].sort()).toEqual(["a", "b", "c"]);
    expect([...clausesWithin([], keysOf)]).toEqual([]);
  });
});

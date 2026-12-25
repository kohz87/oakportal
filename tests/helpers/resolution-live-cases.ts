import fc from "fast-check";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { makeLiveDocument } from "@/lib/live-doc/make-live-document";
import { toLivePerson } from "@/lib/live-doc/people/to-live-person";
import { composeResolutions } from "@/lib/templates/resolutions/compose-resolutions";
import { numberCopies } from "@/lib/templates/resolutions/number-copies";
import type { ResolutionClause } from "@/lib/templates/resolutions/resolution-clause";
import type { ResolutionItem, ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { subjectLineOf } from "@/lib/templates/resolutions/subject-line-of";
import { decideSections } from "@/lib/templates/sections/decide-sections";
import { listSections } from "@/lib/templates/sections/list-sections";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

export type ResolutionCase = { list: ResolutionList; people: number[]; solvent: string };
// The document of a case as the server makes it. typed: as it was made before a document had a list, from the text for its resolutions.
// wordingLine: the line of the template that holds their wording.
export function makeResolutionCase({ list, people, solvent }: ResolutionCase, typed?: string, wordingLine = "{{resolution.wording}}"): LiveDocument {
  const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
  const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "required"), ...attrs }, content });
  const clause = (id: string, ...content: TiptapNode[]): [string, ResolutionClause] => [id, { id, name: "ZZ " + id, doc: { type: "doc", content }, placeholders: [] }];
  const CLAUSES = new Map([
    clause("plain", line("Clause plain for {{custom.bank}}.")),
    clause("lists", line("Clause lists of"), section("a", { repeat: "directors" }, line("{{director.name}}")), section("b", { use: "off", rule: { field: "custom.solvent", op: "truthy" } }, line("It is solvent."))),
  ]);
  const TEMPLATE: TiptapNode = {
    type: "doc",
    content: [section("open", {}, line("Of {{company.name}}")), section("subject", { use: "off", rule: { field: "resolution.subjectLine", op: "truthy" } }, line("About {{resolution.subjectLine}}")), section("slot", { repeat: "resolutions", numbered: true, numberStop: true }, line("{{resolution.heading}}"), line(wordingLine)), section("sign", { repeat: "directors" }, line("Signed {{director.name}}"))],
  };
  const { doc, partials, off } = typed === undefined ? composeResolutions(TEMPLATE, list, CLAUSES) : { doc: TEMPLATE, partials: new Map(), off: [] };
  const subject = typed === undefined ? undefined : subjectLineOf({ "resolution.items": typed });
  const data = { company: { name: "ZZ Kopi" }, custom: { solvent }, "custom.solvent": solvent, ...(typed === undefined ? {} : { "resolution.items": typed, ...(subject ? { "resolution.subjectLine": subject } : {}) }) };
  return makeLiveDocument({
    template: doc, partials, data, specs: [], peopleIdKeys: {}, idKeys: {}, companyName: "ZZ", at: "2026-12-23T01:02:03.000Z", byId: null,
    decisions: decideSections(listSections(doc), { person: Object.fromEntries(off.map((id) => [id, false])), values: { "custom.solvent": solvent, "resolution.subjectLine": subject ?? "" } }),
    people: { "repeat.directors": people.map((i) => toLivePerson({ key: "contact:" + i, idKey: null, fromContacts: false, values: { "director.name": "ZZ Person " + i } } as never)) },
  });
}
const KINDS: ((id: string) => ResolutionItem)[] = [
  (id) => ({ id, kind: "PARTIAL", heading: "ZZ " + id, partialId: "plain" }),
  (id) => ({ id, kind: "PARTIAL", heading: "ZZ " + id, partialId: "lists" }),
  (id) => ({ id, kind: "CUSTOM", heading: "ZZ " + id, body: "Own body of " + id + ".\n\nAnd more." }),
];
// Six resolutions there could be, each always the same one; a list has some of them in any order, each on or off.
export const ALL_RESOLUTIONS = numberCopies(["i0", "i1", "i2", "i3", "i4", "i5"].map((id, at) => KINDS[at % 3]!(id)));
export const resolutionCases: fc.Arbitrary<ResolutionCase> = fc.record({
  list: fc.shuffledSubarray(ALL_RESOLUTIONS.map((_, at) => at)).chain((picked) => fc.array(fc.boolean(), { minLength: 6, maxLength: 6 }).chain((on) => fc.constantFrom("", "ZZ One", "ZZ Two").map((subject) => ({ subject, items: picked.map((at) => (on[at] ? ALL_RESOLUTIONS[at]! : { ...ALL_RESOLUTIONS[at]!, on: false as const })) })))),
  people: fc.shuffledSubarray([0, 1, 2]),
  solvent: fc.constantFrom("", "Yes"),
});

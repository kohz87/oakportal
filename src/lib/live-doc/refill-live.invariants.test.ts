import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { decideSections } from "@/lib/templates/sections/decide-sections";
import { listSections } from "@/lib/templates/sections/list-sections";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { sectionRuleValues } from "@/lib/templates/sections/section-rule-values";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { alignLive } from "./align-live";
import { checkLiveJson } from "./check-live-json";
import { hasOwnWording } from "./has-own-wording";
import type { LiveDocument } from "./live-document";
import { makeLiveDocument } from "./make-live-document";
import { removePerson } from "./people/remove-person";
import { toLivePerson } from "./people/to-live-person";
import { refillLive } from "./refill-live";
import { renderLiveHtml } from "./render-live-html";
import { setField } from "./set-field";
import { toggleSection } from "./toggle-section";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
const TEMPLATE: TiptapNode = {
  type: "doc",
  content: [
    section("open", { use: "required" }, line("Of {{company.name}} on {{date}}, {{place}}. UEN {{company.uen}}.")),
    section("bank", { use: "off", rule: { field: "bank", op: "truthy" } }, line("Bank {{bank}} of {{place}}.")),
    section("each", { repeat: "directors" }, line("I, {{director.name}}, hold {{item.shares}}."), { type: "oakSignature", attrs: { role: "Director", fields: ["signature"] } }),
    section("last", { use: "on" }, line("Signed at {{place}}.")),
  ],
};
const PEOPLE = ["ZZ Tan", "ZZ Lim", "ZZ Ong"];
const SPECS: FieldSpec[] = [{ key: "date", label: "Date", type: "text", choices: [], source: "set" }];
type Answers = { date: string; place: string; bank: string; name: string; people: number[]; shares: string; last: boolean | null };

// The document the server makes from these answers.
function make(answers: Answers): LiveDocument {
  const { people, shares, last, name, ...typed } = answers;
  const data = { ...typed, company: { name, uen: "ZZ1" } };
  const sections = listSections(TEMPLATE);
  return makeLiveDocument({
    template: TEMPLATE, partials: new Map(), data, specs: SPECS, peopleIdKeys: {}, idKeys: {}, companyName: "ZZ", at: "2026-12-23T01:02:03.000Z", byId: null,
    decisions: decideSections(sections, { batch: last === null ? {} : { last }, values: sectionRuleValues(sections, data) }),
    people: { "repeat.directors": people.map((i) => toLivePerson({ key: "contact:" + i, idKey: null, fromContacts: false, values: { "director.name": PEOPLE[i]!, "item.shares": shares } } as never)) },
  });
}
const text = fc.stringMatching(/^[a-zA-Z0-9<&{][a-zA-Z0-9<&{} ]{0,8}[a-zA-Z0-9]$/);
const answers: fc.Arbitrary<Answers> = fc.record({
  date: fc.oneof(text, fc.constant("")), place: text, bank: fc.oneof(text, fc.constant("")), name: text, shares: fc.oneof(text, fc.constant("")), last: fc.constantFrom(true, false, null),
  people: fc.shuffledSubarray([0, 1, 2]),
});
// Words of a person's own at the end of a part of the text that is on.
type Words = { part: number; text: string }[];
const words = fc.array(fc.record({ part: fc.nat(6), text: fc.stringMatching(/^own[a-z]{4}$/) }), { minLength: 1, maxLength: 3 });
const write = (live: LiveDocument, own: Words): LiveDocument =>
  own.reduce((doc, { part, text: said }) => {
    const content = doc.doc.content!;
    return { ...doc, doc: { ...doc.doc, content: content.map((node, i) => (i === part % content.length ? { ...node, content: [...node.content!, line(said)] } : node)) } };
  }, live);
const print = (live: LiveDocument) => renderLiveHtml(live);
const valid = (live: LiveDocument) => checkLiveJson(JSON.parse(JSON.stringify({ contentJson: live.doc, liveState: live.state })));

describe("answers and a person's own wording", () => {
  it("whatever answers, sections and people change, a document nobody wrote in is what the server makes", () => {
    fc.assert(fc.property(answers, answers, (a, b) => {
      const now = refillLive(make(b), make(a))!;
      expect(print(now)).toBe(print(make(b)));
      expect(now.state.sectionOrder).toEqual(make(b).state.sectionOrder);
      expect(hasOwnWording(make(a), now)).toBe(false);
      valid(now);
    }));
  });

  it("own words are never touched by an answer: they stay where they stand, and are back when their section or person is", () => {
    fc.assert(fc.property(answers, answers, answers, words, (a, b, c, own) => {
      const mine = write(make(a), own);
      const away = refillLive(make(c), refillLive(make(b), mine)!)!;
      valid(away);
      const back = refillLive(make(a), away)!;
      expect(print(back)).toBe(print(mine));
      for (const live of [mine, away, back]) expect(hasOwnWording(make(b), live)).toBe(true);
      // Nothing of the old answers is left behind beside the words.
      const bare = own.reduce((html, { text: said }) => html.replace("<p>" + said + "</p>", ""), print(away));
      expect(bare.replace(/\n+/g, "\n").trim()).toBe(print(make(c)).trim());
    }));
  });

  it("what is typed over a listed person or a UEN is the document's own, and stays", () => {
    fc.assert(fc.property(answers.filter((a) => a.people.length > 0), answers, text, (a, b, value) => {
      const live = make(a);
      const by = { source: "person" as const, sourceNote: null, idKey: null, at: "", byId: null };
      const who = { list: "repeat.directors", key: "contact:" + a.people[0] };
      const typed = { doc: live.doc, state: setField(setField(live.state, { key: "company.uen", person: null }, { value, ...by }), { key: "name", person: who }, { value, ...by }) };
      expect(hasOwnWording(live, typed)).toBe(true);
      const back = refillLive(make({ ...a, date: "ZZ" }), refillLive(make(b), typed)!)!;
      expect(back.state.fields["company.uen"]!.value).toBe(value);
      expect(back.state.people["repeat.directors"]!.find((one) => one.key === who.key)!.fields.name!.value).toBe(value);
    }));
  });

  it("a document of another text is not filled", () => {
    const other: TiptapNode = { ...TEMPLATE, content: TEMPLATE.content!.slice(0, 2) };
    const live = make({ date: "a", place: "b", bank: "", name: "c", people: [0], shares: "1", last: null });
    const fresh = makeLiveDocument({ template: other, partials: new Map(), data: {}, specs: [], peopleIdKeys: {}, idKeys: {}, companyName: "", at: "", byId: null, decisions: [] });
    expect(refillLive(fresh, live)).toBeNull();
  });
});

describe("the page a draft is made from", () => {
  it("prints exactly what was shown, when only words were written in it", () => {
    fc.assert(fc.property(answers, answers, fc.option(words, { nil: [] }), (a, b, own) => {
      const shown = refillLive(make(b), write(make(a), own))!;
      const { live, changed } = alignLive(make(b), shown, {});
      expect(changed).toEqual([]);
      expect(print(live)).toBe(print(shown));
      expect(live.state.removedPeople).toEqual({});
      valid(live);
    }));
  });

  it("is refused by name when a value, a person or a section reads otherwise than the server's and nobody typed it", () => {
    const a: Answers = { date: "1", place: "p", bank: "b", name: "n", people: [0, 1], shares: "1", last: null };
    const moved = (b: Partial<Answers>, shown = make(a)) => alignLive(make({ ...a, ...b }), shown, {}).changed;
    expect(moved({ name: "other" })).toEqual(["Company name"]);
    expect(moved({ date: "2" })).toEqual(["Date"]);
    expect(moved({ people: [1, 0] })).toEqual(["who is listed"]);
    expect(moved({ bank: "" })).toEqual(["ZZ bank", "Bank"]);
    expect(moved({}, toggleSection(make(a), "last", false, "person"))).toEqual(["ZZ last"]);
    expect(moved({}, removePerson(make(a), "repeat.directors", "contact:0"))).toContain("who is listed");
  });
});

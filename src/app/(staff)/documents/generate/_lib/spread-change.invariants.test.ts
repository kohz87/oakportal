import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { applyLiveRules } from "@/lib/live-doc/apply-live-rules";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { makeLiveDocument } from "@/lib/live-doc/make-live-document";
import { addPerson } from "@/lib/live-doc/people/add-person";
import { removePerson } from "@/lib/live-doc/people/remove-person";
import { toLivePerson } from "@/lib/live-doc/people/to-live-person";
import { printFieldValue } from "@/lib/live-doc/print-field-value";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { toggleSection } from "@/lib/live-doc/toggle-section";
import type { CompanyAnswer, CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { formatPersonAnswer } from "@/lib/templates/oak-doc/format-person-answer";
import { decideSections } from "@/lib/templates/sections/decide-sections";
import { listSections } from "@/lib/templates/sections/list-sections";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { sectionRuleValues } from "@/lib/templates/sections/section-rule-values";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";
import { setLiveValues } from "../../_live/_lib/set-live-values";
import { typedValue } from "../../_live/_lib/typed-value";
import type { DocumentAt } from "./document-at";
import { layWording } from "./lay-wording";
import { ownAnswers } from "./own-answers";
import { pickedValues } from "./picked-values";
import { setOwnAnswer } from "./set-own-answer";
import { spreadChange } from "./spread-change";
import { INITIAL_WIZARD_STATE, type WizardState } from "./wizard-types";
import { wordingOnly } from "./wording-only";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
// Two templates that share the date, the fee, the nominee, the company's name and the list of directors.
const TEMPLATES: Record<string, TiptapNode> = {
  minutes: { type: "doc", content: [
    section("open", { use: "required" }, line("Of {{company.name}} on {{date}}, for {{fee}}. UEN {{company.uen}}.")),
    section("bank", { use: "off", rule: { field: "bank", op: "truthy" } }, line("Bank {{bank}}.")),
    section("nominee", { use: "on" }, line("Nominee {{nominee.name}} of {{nominee.address}}.")),
    section("each", { repeat: "directors" }, line("I, {{director.name}}, hold {{item.shares}}.")),
  ] },
  consent: { type: "doc", content: [
    section("top", { use: "required" }, line("{{nominee.name}} of {{nominee.address}} agrees with {{company.name}} on {{date}} for {{fee}}.")),
    section("all", { repeat: "directors" }, line("Seen by {{director.name}}, {{item.shares}}.")),
  ] },
};
const DETAILS: FieldSpec[] = [{ key: "nominee.address", label: "Address", type: "textarea", choices: [], source: "inferred" }];
const SHARED: FieldSpec[] = [
  { key: "date", label: "Date", type: "date", choices: [], source: "set" },
  { key: "fee", label: "Fee", type: "currency", choices: [], source: "set" },
  { key: "bank", label: "Bank", type: "text", choices: [], source: "inferred" },
];
const QUESTIONS: CompanyQuestion[] = [{ key: "nominee.name", label: "Nominee", type: "person", groups: [], peopleOnly: true, details: DETAILS }];
const SPECS: FieldSpec[] = [...SHARED, { key: "nominee.name", label: "Nominee", type: "person", choices: [], source: "set" }, ...DETAILS];
const NAMES: Record<string, string> = { "officer:a": "ZZ Tan", "officer:b": "ZZ Lim", "officer:c": "ZZ Ong" };
const LISTS: PersonQuestionSection[] = [{ section: "repeat.directors", label: "Directors", rule: {} as never, fields: [{ key: "shares", label: "Shares", type: "number" } as never], companies: [], usedBy: [] }];
const LIST = "repeat.directors";
const COMPANIES = ["one", "two"];

const listed = (key: string, shares: string): LivePerson => toLivePerson({ key, idKey: null, fromContacts: false, values: { "director.name": NAMES[key]!, "item.shares": shares } } as never);
const nominee = (answer: CompanyAnswer | undefined): Record<string, string> => {
  if (!answer || "none" in answer || "fee" in answer) return { "nominee.name": "", "nominee.address": "" };
  if ("text" in answer) return { "nominee.name": answer.text, "nominee.address": answer.details?.["nominee.address"] ?? "" };
  return { "nominee.name": NAMES[answer.person]!, "nominee.address": NAMES[answer.person] + "'s home" };
};

// What the server makes of the batch's answers for one document, in short.
function make(state: WizardState, at: DocumentAt): LiveDocument {
  const own = ownAnswers(state.own, at);
  const answers = { ...state.companyAnswers[at.companyId], ...own.companyAnswers };
  const master = { ...state.masterValues, ...own.masterValues };
  const typed = Object.fromEntries(SHARED.map((spec) => [spec.key, printFieldValue(spec, master[spec.key] ?? "")]));
  const name = answers["company.name"];
  const data = { ...typed, ...nominee(answers["nominee.name"]), company: { name: name && "text" in name ? name.text : "ZZ " + at.companyId, uen: "ZZ1" } };
  const sections = listSections(TEMPLATES[at.templateId]!);
  const people = own.people?.[LIST] ?? state.people[at.companyId]?.[LIST] ?? [];
  const decisions = decideSections(sections, { person: state.sectionTicks.companies[at.companyId]?.[at.templateId], batch: state.sectionTicks.batch[at.templateId], values: sectionRuleValues(sections, data) });
  return makeLiveDocument({
    template: TEMPLATES[at.templateId]!, partials: new Map(), data, specs: SPECS, peopleIdKeys: {}, idKeys: {}, companyName: "ZZ", at: "2026-12-23T01:02:03.000Z", byId: null, decisions,
    changed: new Set(name ? ["company.name"] : []),
    people: { [LIST]: people.map((key) => listed(key, formatPersonAnswer(state.personAnswers[at.companyId]?.[LIST]?.[key]?.shares ?? "", "number").text)) },
  });
}
const print = (live: LiveDocument) => renderLiveHtml(live);
const START: WizardState = { ...INITIAL_WIZARD_STATE, companyIds: COMPANIES, templateIds: Object.keys(TEMPLATES), companyAnswers: { one: { "nominee.name": { person: "officer:a", origin: "listed" } } }, people: { one: { [LIST]: ["officer:a", "officer:b"] }, two: { [LIST]: ["officer:b"] } } };
const EVERY: DocumentAt[] = COMPANIES.flatMap((companyId) => Object.keys(TEMPLATES).map((templateId) => ({ companyId, templateId })));

type Edit = { kind: "date" | "fee" | "bank" | "name" | "typed nominee" | "picked nominee" | "tick" | "person" | "shares"; value: string; on: boolean };
const word = fc.stringMatching(/^[A-Za-z][A-Za-z ]{0,6}[A-Za-z]$/);
const edit: fc.Arbitrary<Edit> = fc.oneof(
  fc.record({ kind: fc.constant("date" as const), value: fc.constantFrom("", "1 Dec 2026", "3 Feb 2027"), on: fc.boolean() }),
  fc.record({ kind: fc.constant("fee" as const), value: fc.constantFrom("", "1,200.00", "5.00"), on: fc.boolean() }),
  fc.record({ kind: fc.constant("picked nominee" as const), value: fc.constantFrom(...Object.keys(NAMES)), on: fc.boolean() }),
  fc.record({ kind: fc.constantFrom("person" as const), value: fc.constantFrom(...Object.keys(NAMES)), on: fc.boolean() }),
  fc.record({ kind: fc.constant("shares" as const), value: fc.constantFrom("", "1,000", "7"), on: fc.boolean() }),
  fc.record({ kind: fc.constantFrom("bank" as const, "name" as const, "typed nominee" as const, "tick" as const), value: word, on: fc.boolean() }),
);
// The change as the page makes it, with its rules.
function apply(live: LiveDocument, { kind, value, on }: Edit): LiveDocument {
  const put = (values: Parameters<typeof setLiveValues>[1], person: { list: string; key: string } | null = null) => applyLiveRules({ doc: live.doc, state: setLiveValues(live.state, values, person, "me") }).live;
  const picked = (values: Record<string, string>) => Object.fromEntries(Object.entries(values).map(([key, one]) => [key, { value: one, source: "company" as const, sourceNote: null, idKey: null }]));
  if (kind === "typed nominee") return put({ "nominee.name": typedValue(value), "nominee.address": typedValue(value + " Road") });
  if (kind === "picked nominee") return put(picked(nominee({ person: value })));
  if (kind === "name") return put({ "company.name": typedValue(value) });
  if (kind === "tick") return toggleSection(live, live.state.sectionOrder.includes("nominee") ? "nominee" : "all", on, "person");
  const people = live.state.people[LIST]!;
  if (kind === "shares") return people[0] ? put({ "item.shares": typedValue(value) }, { list: LIST, key: people[0].key }) : live;
  if (kind === "person") {
    const next = people.some((one) => one.key === value) ? removePerson(live, LIST, value) : addPerson(live, LIST, listed(value, ""));
    return next.doc.content?.length ? next : live;
  }
  return put({ [kind]: typedValue(value) });
}
const known = (state: WizardState, at: DocumentAt, live: LiveDocument, edits: readonly Edit[]) => ({
  shared: SHARED, questions: QUESTIONS, lists: LISTS,
  picks: [
    ...pickedValues(live.state, QUESTIONS, state, at),
    ...edits.flatMap((one) => (one.kind === "picked nominee" ? [{ key: "nominee.name", answer: { person: one.value, origin: "listed" as const }, values: nominee({ person: one.value }) }] : [])),
  ],
});
const at = fc.constantFrom(...EVERY);
const steps = fc.array(fc.record({ at, edit }), { minLength: 1, maxLength: 6 });
const read = (state: WizardState, one: DocumentAt) => ({ templateId: one.templateId, word: false, live: make(state, one), record: {}, held: [], asks: [], resolutions: null, agreementId: null, paper: { pageSize: "A4", margins: { top: 25, right: 20, bottom: 25, left: 20 } }, title: "ZZ", version: 1, read: {}, seal: null, ids: {} });

describe("a change in one document", () => {
  it("is an answer from which every document is made, and the page it was made on reads as before", () => {
    fc.assert(fc.property(steps, (all) => {
      let state = START;
      for (const { at: here, edit: one } of all) {
        const before = make(state, here);
        const after = apply(before, one);
        state = spreadChange(state, here, before.state, after.state, known(state, here, before, [one]));
        // The page as somebody left it is what the server makes of the answers now.
        expect(print(make(state, here))).toBe(print(after));
      }
    }), { numRuns: 200 });
  });

  it("reaches the documents that ask the same, and no other company's when it is about a company", () => {
    fc.assert(fc.property(at, edit, (here, one) => {
      const before = make(START, here);
      const after = apply(before, one);
      const state = spreadChange(START, here, before.state, after.state, known(START, here, before, [one]));
      for (const other of EVERY) {
        const [was, now] = [make(START, other), make(state, other)];
        const sameCompany = other.companyId === here.companyId;
        if (one.kind === "date" || one.kind === "fee") expect(now.state.fields[one.kind]!.value).toBe(one.value);
        else if (one.kind === "tick") {
          if (other.templateId !== here.templateId) expect(print(now)).toBe(print(was));
        } else if (one.kind !== "bank" && !sameCompany) expect(print(now)).toBe(print(was));
        else if (one.kind === "name") expect(now.state.fields["company.name"]!.value).toBe(one.value);
        else if (one.kind === "person") expect(now.state.people[LIST]!.map(({ key }) => key)).toEqual(after.state.people[LIST]!.map(({ key }) => key));
      }
    }));
  });

  it("stays in its own document when it was answered for that one only", () => {
    fc.assert(fc.property(at, fc.constantFrom("1 Dec 2026", "3 Feb 2027"), (here, value) => {
      const start = { ...START, own: setOwnAnswer(START.own, here, "masterValues", "date", "") };
      const before = make(start, here);
      const state = spreadChange(start, here, before.state, apply(before, { kind: "date", value, on: true }).state, known(start, here, before, []));
      expect(state.masterValues).toEqual(start.masterValues);
      for (const other of EVERY) expect(make(state, other).state.fields.date!.value).toBe(other.companyId === here.companyId && other.templateId === here.templateId ? value : "");
    }));
  });

  it("taken back with Undo gives the answers back too, a picked person as a person", () => {
    fc.assert(fc.property(at, edit, (here, one) => {
      const before = make(START, here);
      const after = apply(before, one);
      const picks = known(START, here, before, [one]);
      const back = spreadChange(spreadChange(START, here, before.state, after.state, picks), here, after.state, before.state, picks);
      for (const other of EVERY) expect(print(make(back, other))).toBe(print(make(START, other)));
      if (here.companyId === "one") expect(back.companyAnswers.one!["nominee.name"]).toEqual({ person: "officer:a", origin: "listed" });
    }));
  });
});

describe("words somebody wrote in a document", () => {
  const write = (live: LiveDocument, said: string): LiveDocument => ({ ...live, doc: { ...live.doc, content: live.doc.content!.map((node, i) => (i === 0 ? { ...node, content: [...node.content!, line(said)] } : node)) } });
  it("are never touched by an answer given anywhere, also after they were saved without the values and read again", () => {
    fc.assert(fc.property(at, steps, fc.stringMatching(/^own[a-z]{5}$/), fc.boolean(), (mine, all, said, saved) => {
      let state = START;
      let one = layWording(read(state, mine), undefined, undefined);
      one = { ...one, live: write(one.live, said) };
      for (const { at: here, edit: change } of all) {
        const before = here.companyId === mine.companyId && here.templateId === mine.templateId ? one.live : make(state, here);
        const after = apply(before, change);
        state = spreadChange(state, here, before.state, after.state, known(state, here, before, [change]));
        if (before === one.live) one = { ...one, live: after };
        one = saved ? layWording(read(state, mine), undefined, JSON.parse(JSON.stringify(wordingOnly(one.live))) as LiveDocument) : layWording(read(state, mine), one, undefined);
        expect(one.lost).toBe(false);
        expect(print(one.live)).toContain("<p>" + said + "</p>");
        // Around the words stands what the answers give, and nothing else.
        expect(print(one.live).replace("<p>" + said + "</p>", "").replace(/\n+/g, "\n").trim()).toBe(print(make(state, mine)).trim());
      }
    }), { numRuns: 200 });
  });

  it("are saved without what the records and the answers gave", () => {
    const state = { ...START, masterValues: { fee: "1200", date: "2026-12-01" } };
    const live = write(make(state, EVERY[0]!), "my own words");
    const kept = JSON.stringify(wordingOnly(live));
    expect(kept).toContain("my own words");
    for (const secret of ["1,200", "1 Dec 2026", "ZZ1", "ZZ one", "'s home"]) expect(kept).not.toContain(secret);
  });
});

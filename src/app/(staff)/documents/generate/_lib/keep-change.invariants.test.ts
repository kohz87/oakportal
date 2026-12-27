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
import { baseSectionIds } from "@/lib/live-doc/sections/base-section-ids";
import { moveLiveSection } from "@/lib/live-doc/sections/move-live-section";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { toggleSection } from "@/lib/live-doc/toggle-section";
import type { CompanyAnswer, CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { formatPersonAnswer } from "@/lib/templates/oak-doc/format-person-answer";
import { pickRecordKey } from "@/lib/templates/party/pick-record-key";
import { arrangeSections } from "@/lib/templates/sections/arrange-sections";
import { decideSections } from "@/lib/templates/sections/decide-sections";
import { listSections } from "@/lib/templates/sections/list-sections";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { sectionRuleValues } from "@/lib/templates/sections/section-rule-values";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";
import { setLiveValues } from "../../_live/_lib/set-live-values";
import { typedValue } from "../../_live/_lib/typed-value";
import { answersApart } from "./answers-apart";
import type { DocumentAt } from "./document-at";
import { documentAnswers } from "./document-answers";
import { keepChange } from "./keep-change";
import { layWording } from "./lay-wording";
import { ownAnswers } from "./own-answers";
import { pickedValues } from "./picked-values";
import { setOwnAnswer } from "./set-own-answer";
import { INITIAL_WIZARD_STATE, type WizardState } from "./wizard-types";
import { wordingOnly } from "./wording-only";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
// Two templates that ask the same: the date, the fee, the nominee, the company's name and the list of directors.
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

// What the server makes of the answers of one document, in short.
function make(state: WizardState, at: DocumentAt): LiveDocument {
  const { companyAnswers: answers, masterValues: master, people: picked, personAnswers } = documentAnswers(state, at);
  const typed = Object.fromEntries(SHARED.map((spec) => [spec.key, printFieldValue(spec, master[spec.key] ?? "")]));
  const name = answers["company.name"];
  const data = { ...typed, ...nominee(answers["nominee.name"]), company: { name: name && "text" in name ? name.text : "ZZ " + at.companyId, uen: "ZZ1" } };
  const mine = ownAnswers(state.own, at).sections;
  const template = arrangeSections(TEMPLATES[at.templateId]!, mine?.order ?? [], [], false);
  const sections = listSections(template);
  const people = (picked[LIST] ?? []).map(pickRecordKey);
  const decisions = decideSections(sections, { person: state.sectionTicks.companies[at.companyId]?.[at.templateId], batch: state.sectionTicks.batch[at.templateId], values: sectionRuleValues(sections, data) });
  return makeLiveDocument({
    template, partials: new Map(), data, specs: SPECS, peopleIdKeys: {}, idKeys: {}, companyName: "ZZ", at: "2026-12-23T01:02:03.000Z", byId: null, decisions,
    changed: new Set(name ? ["company.name"] : []),
    people: { [LIST]: people.map((key) => listed(key, formatPersonAnswer(personAnswers[LIST]?.[key]?.shares ?? "", "number").text)) },
  });
}
const print = (live: LiveDocument) => renderLiveHtml(live);
const START: WizardState = { ...INITIAL_WIZARD_STATE, companyIds: COMPANIES, templateIds: Object.keys(TEMPLATES), companyAnswers: { one: { "nominee.name": { person: "officer:a", origin: "listed" } } }, people: { one: { [LIST]: ["officer:a", "officer:b"] }, two: { [LIST]: ["officer:b"] } } };
const EVERY: DocumentAt[] = COMPANIES.flatMap((companyId) => Object.keys(TEMPLATES).map((templateId) => ({ companyId, templateId })));

type Edit = { kind: "date" | "fee" | "bank" | "name" | "typed nominee" | "picked nominee" | "tick" | "move" | "person" | "shares"; value: string; on: boolean };
const word = fc.stringMatching(/^[A-Za-z][A-Za-z ]{0,6}[A-Za-z]$/);
const edit: fc.Arbitrary<Edit> = fc.oneof(
  fc.record({ kind: fc.constant("date" as const), value: fc.constantFrom("", "1 Dec 2026", "3 Feb 2027"), on: fc.boolean() }),
  fc.record({ kind: fc.constant("fee" as const), value: fc.constantFrom("", "1,200.00", "5.00"), on: fc.boolean() }),
  fc.record({ kind: fc.constant("picked nominee" as const), value: fc.constantFrom(...Object.keys(NAMES)), on: fc.boolean() }),
  fc.record({ kind: fc.constantFrom("person" as const), value: fc.constantFrom(...Object.keys(NAMES)), on: fc.boolean() }),
  fc.record({ kind: fc.constant("shares" as const), value: fc.constantFrom("", "1,000", "7"), on: fc.boolean() }),
  fc.record({ kind: fc.constantFrom("bank" as const, "name" as const, "typed nominee" as const, "tick" as const, "move" as const), value: word, on: fc.boolean() }),
);
// The change as the page makes it, with its rules.
function apply(live: LiveDocument, { kind, value, on }: Edit): LiveDocument {
  const put = (values: Parameters<typeof setLiveValues>[1], person: { list: string; key: string } | null = null) => applyLiveRules({ doc: live.doc, state: setLiveValues(live.state, values, person, "me") }).live;
  const picked = (values: Record<string, string>) => Object.fromEntries(Object.entries(values).map(([key, one]) => [key, { value: one, source: "company" as const, sourceNote: null, idKey: null }]));
  if (kind === "typed nominee") return put({ "nominee.name": typedValue(value), "nominee.address": typedValue(value + " Road") });
  if (kind === "picked nominee") return put(picked(nominee({ person: value })));
  if (kind === "name") return put({ "company.name": typedValue(value) });
  if (kind === "tick") return toggleSection(live, live.state.sectionOrder.includes("nominee") ? "nominee" : "all", on, "person");
  if (kind === "move") return moveLiveSection(live, baseSectionIds(live.state)[value.length % baseSectionIds(live.state).length]!, on ? 0 : value.length % 3);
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
    ...pickedValues(live.state, QUESTIONS, state, at, {}),
    ...edits.flatMap((one) => (one.kind === "picked nominee" ? [{ key: "nominee.name", answer: { person: one.value, origin: "listed" as const }, values: nominee({ person: one.value }) }] : [])),
  ],
});
const at = fc.constantFrom(...EVERY);
const steps = fc.array(fc.record({ at, edit }), { minLength: 1, maxLength: 6 });
const read = (state: WizardState, one: DocumentAt) => ({ templateId: one.templateId, word: false, live: make(state, one), record: {}, held: [], asks: [], specs: SPECS, resolutions: null, agreementId: null, agreed: {}, paper: { pageSize: "A4", margins: { top: 25, right: 20, bottom: 25, left: 20 } }, title: "ZZ", version: 1, read: {}, seal: null, ids: {} });

describe("a change in one document", () => {
  it("is an answer from which that document is made, and the page it was made on reads as before", () => {
    fc.assert(fc.property(steps, (all) => {
      let state = START;
      for (const { at: here, edit: one } of all) {
        const before = make(state, here);
        const after = apply(before, one);
        state = keepChange(state, here, before.state, after.state, known(state, here, before, [one]));
        // The page as somebody left it is what the server makes of the answers now.
        expect(print(make(state, here))).toBe(print(after));
      }
    }), { numRuns: 200 });
  });

  it("reaches no other document, whichever company or template it is of", () => {
    fc.assert(fc.property(steps, (all) => {
      let state = START;
      for (const { at: here, edit: one } of all) {
        const others = EVERY.filter((other) => other.companyId !== here.companyId || other.templateId !== here.templateId);
        const was = others.map((other) => print(make(state, other)));
        const before = make(state, here);
        state = keepChange(state, here, before.state, apply(before, one).state, known(state, here, before, [one]));
        expect(others.map((other) => print(make(state, other)))).toEqual(was);
      }
    }), { numRuns: 200 });
  });

  it("can put in somebody the list does not offer, who is kept as added by hand; the others stay as they were picked", () => {
    const at = EVERY[0]!;
    const before = make(START, at);
    const after = addPerson(before, LIST, listed("officer:c", ""));
    const offers = [{ ...LISTS[0]!, companies: [{ companyId: "one", companyName: "ZZ", officers: [{ key: "officer:a", name: "ZZ Tan", roles: [], sources: ["officers" as const], corporate: false }], shareholders: [] }] }];
    const state = keepChange(START, at, before.state, after.state, { ...known(START, at, before, []), lists: offers });
    expect(state.own.one!.minutes!.people).toEqual({ [LIST]: ["officer:a", "officer:b", "added:officer:c"] });
  });

  it("taken back with Undo gives the answers back too, a picked person as a person", () => {
    fc.assert(fc.property(at, edit, (here, one) => {
      const before = make(START, here);
      const after = apply(before, one);
      const picks = known(START, here, before, [one]);
      const back = keepChange(keepChange(START, here, before.state, after.state, picks), here, after.state, before.state, picks);
      for (const other of EVERY) expect(print(make(back, other))).toBe(print(make(START, other)));
      if (here.companyId === "one") expect(documentAnswers(back, here).companyAnswers["nominee.name"]).toEqual({ person: "officer:a", origin: "listed" });
    }));
  });
});

describe("words somebody wrote in a document", () => {
  const write = (live: LiveDocument, said: string): LiveDocument => ({ ...live, doc: { ...live.doc, content: live.doc.content!.map((node, i) => (i === 0 ? { ...node, content: [...node.content!, line(said)] } : node)) } });
  it("are never touched by an answer given anywhere, also after they were saved without the values and read again", () => {
    fc.assert(fc.property(at, steps, fc.stringMatching(/^own[a-z]{5}$/), fc.boolean(), (mine, all, said, saved) => {
      let state = START;
      let one = layWording(read(state, mine), undefined, undefined, []);
      one = { ...one, live: write(one.live, said) };
      for (const { at: here, edit: change } of all) {
        const before = here.companyId === mine.companyId && here.templateId === mine.templateId ? one.live : make(state, here);
        const after = apply(before, change);
        state = keepChange(state, here, before.state, after.state, known(state, here, before, [change]));
        if (before === one.live) one = { ...one, live: after };
        one = saved ? layWording(read(state, mine), undefined, JSON.parse(JSON.stringify(wordingOnly(one.live))) as LiveDocument, []) : layWording(read(state, mine), one, undefined, []);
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

// Join review, 28 Dec 2026: a blank or "the date of signing" over the agreement's date gave no answer, and Generate then said that something had changed.
it("the agreement's own date back in its place is nobody's answer, whatever was typed before it", () => {
  const at = EVERY[0]!;
  const { state: live } = make(START, at);
  const key = "agreement.effectiveDate";
  const shared = [{ key, label: "Effective date", type: "date" as const, choices: [], source: "inferred" as const }];
  const dated = (value: string, source: "agreement" | "person") => ({ ...live, fieldOrder: [...live.fieldOrder, key], fields: { ...live.fields, [key]: { ...live.fields.bank!, type: "date" as const, value, source } } });
  const asks = { shared, questions: QUESTIONS, lists: LISTS, picks: [], agreed: { [key]: { value: "1 Jan 2027", sourceNote: null, text: "ZZ", forWords: true } } };
  const typed = keepChange(START, at, dated("1 Jan 2027", "agreement"), dated("3 Feb 2027", "person"), asks);
  expect(ownAnswers(typed.own, at).masterValues).toEqual({ [key]: "2027-02-03" });
  expect(keepChange(typed, at, dated("3 Feb 2027", "person"), dated("1 Jan 2027", "agreement"), asks).own).toEqual(START.own);
});

it("who changes the order of an agreement's people has chosen that agreement, though it was the only one; nothing else chooses it", () => {
  const at = EVERY[0]!;
  const live = make(START, at).state;
  const signers = [listed("officer:a", ""), listed("officer:b", "")];
  const before = { ...live, people: { ...live.people, "repeat.signers": signers } };
  const changed = { ...before, people: { ...before.people, "repeat.signers": signers.slice(0, 1) } };
  const asks = { shared: SHARED, questions: QUESTIONS, lists: LISTS, picks: [], agreementId: "zz-only" };
  expect(keepChange(START, at, before, changed, asks).own[at.companyId]?.[at.templateId]?.agreementId).toBe("zz-only");
  expect(keepChange(START, at, before, before, asks).own).toEqual(START.own);
});

describe("a batch from the time when its documents shared their answers", () => {
  it("opens with every document as it was, and shares nothing from there on", () => {
    const shared = fc.record({
      date: fc.constantFrom("", "2026-12-01"), fee: fc.constantFrom("", "1200"), bank: fc.constantFrom("", "ZZ Bank"),
      people: fc.subarray(Object.keys(NAMES)), shares: fc.constantFrom("", "7"), tick: fc.option(fc.boolean(), { nil: undefined }), ownDate: fc.option(fc.constantFrom("", "2027-02-03"), { nil: undefined }), at,
    });
    fc.assert(fc.property(shared, ({ date, fee, bank, people, shares, tick, ownDate, at: mine }) => {
      const old: WizardState = {
        ...START,
        masterValues: { date, fee, bank },
        people: { ...START.people, one: { [LIST]: people } },
        personAnswers: { one: { [LIST]: { "officer:a": { shares } } } },
        sectionTicks: { batch: tick === undefined ? {} : { minutes: { nominee: tick } }, companies: { two: { minutes: { bank: true } } } },
        own: ownDate === undefined ? {} : setOwnAnswer({}, mine, "masterValues", "date", ownDate),
      };
      const now = answersApart(old);
      for (const one of EVERY) expect(print(make(now, one))).toBe(print(make(old, one)));
      expect([now.masterValues, now.companyAnswers, now.people, now.personAnswers, now.sectionTicks.batch]).toEqual([{}, {}, {}, {}, {}]);
      expect(answersApart(now)).toBe(now);
    }));
  });
});

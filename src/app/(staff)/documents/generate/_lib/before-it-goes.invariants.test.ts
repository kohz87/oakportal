import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { DocumentSeal } from "@/lib/seal/document-seal";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { sealDifferences } from "@/lib/seal/seal-differences";
import { makeLiveExample } from "../../../../../../tests/helpers/make-live-example";
import type { DocumentState } from "./document-state";
import { overviewText } from "./overview-text";
import { documentView, type DrawnDocument } from "./document-view";
import { movedMessage } from "./moved-message";
import { beforeGenerateText } from "./before-generate-text";

const PARTS = ["name", "words", "value a", "value b"];
const seal = fc.record(Object.fromEntries(PARTS.map((part) => [part, fc.option(fc.record({ label: fc.constant("Label of " + part), mark: fc.constantFrom("1", "2", null) }), { nil: undefined })]))).map((parts) => Object.fromEntries(Object.entries(parts).filter(([, one]) => one)) as DocumentSeal);
// What a document is read from: the wording and one value of the record, which are nobody's here, and an answer, which is.
type From = { clause: string; address: string; answer: string; number?: string };
const from = fc.record({ clause: fc.constantFrom("one hundred", "nine thousand"), address: fc.constantFrom("ZZ 1", "ZZ 2"), answer: fc.constantFrom("a", "b") });
const read = ({ clause, address, answer, number = "1" }: From, at: string): DrawnDocument => {
  const line = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
  const made = makeLiveExample({ type: "doc", content: [{ type: "oakSection", attrs: newSectionAttrs("one", "ZZ", "required"), content: [line(clause), line("{{address}}"), line("{{answer}}")] }] }, { address, answer });
  const live: LiveDocument = { ...made, state: { ...made.state, fields: Object.fromEntries(Object.entries(made.state.fields).map(([key, field]) => [key, { ...field, at }])) } };
  const mark = (label: string, value: string) => ({ label, mark: value });
  return { stamp: answer, one: { templateId: "t", title: "ZZ", version: 1, seal: null, paper: { pageSize: "A4", margins: { top: 25, right: 20, bottom: 25, left: 20 } }, ids: { "officer:o1": number }, read: { wording: mark("the standard wording", clause), "record address": mark("Address", address) }, word: false, specs: [], made: live, live, record: {}, held: [], asks: [], resolutions: null, agreementId: null, agreed: {}, lost: false, aside: [] } };
};

describe("what is made is what the person had on the screen last", () => {
  it("two seals differ in exactly the parts that are not the same, and one without a mark is the same as another without only", () => {
    fc.assert(
      fc.property(seal, seal, (a, b) => {
        expect(sealDifferences(a, a)).toEqual([]);
        expect(sealDifferences(a, b).sort()).toEqual(sealDifferences(b, a).sort());
        const different = PARTS.filter((part) => a[part]?.mark !== b[part]?.mark);
        expect(sealDifferences(a, b).sort()).toEqual(different.map((part) => "Label of " + part).sort());
      }),
    );
  });

  it("a document read again is seen only when it shows the same, and what somebody else changed is told whether or not an answer was changed too", () => {
    fc.assert(
      fc.property(from, from, (before, now) => {
        const { view, what } = documentView(read(before, "2026-12-23T01:00:00Z"), read(now, "2026-12-23T02:00:00Z"));
        const others = [...(before.clause !== now.clause ? ["the standard wording"] : []), ...(before.address !== now.address ? ["Address"] : [])];
        expect(what).toEqual(others);
        expect(view).toBe(others.length > 0 ? "moved" : before.answer === now.answer ? "seen" : "own");
        expect(documentView(undefined, read(now, "2026-12-23T02:00:00Z")).view).toBe("new");
      }),
    );
  });

  it("what a document only holds is no change: nobody on record it does not list, no value it does not print, and only what it prints is named", () => {
    fc.assert(
      fc.property(from, from, fc.boolean(), fc.constantFrom("ZZ UEN 1", "ZZ UEN 2"), (before, now, joined, uen) => {
        const [a, b] = [read(before, "2026-12-23T01:00:00Z"), read(now, "2026-12-23T02:00:00Z")];
        const { live } = b.one;
        const officers = joined ? [{ key: "officer:zz", idKey: null, fields: { "officer.name": { value: "ZZ New", source: "company" as const } } }] : [];
        const held = { ...b, one: { ...b.one, live: { ...live, state: { ...live.state, people: { ...live.state.people, officers }, fields: { ...live.state.fields, "company.uen": { ...live.state.fields.address!, value: uen } } } }, read: { ...b.one.read, "list directors": { label: "the people on record", mark: String(joined) }, "record company.uen": { label: "UEN", mark: uen } } } };
        expect(documentView(a, held).view === "seen").toBe(before.clause === now.clause && before.address === now.address && before.answer === now.answer);
        if (before.clause !== now.clause || before.address !== now.address) expect(documentView(a, held).what).toEqual(documentView(a, b).what);
      }),
    );
  });

  it("an agreement or a list that is another one while every answer is the same is somebody else's doing", () => {
    const before = read({ clause: "one hundred", address: "ZZ 1", answer: "a" }, "2026-12-23T01:00:00Z");
    const now = { ...before, one: { ...before.one, agreementId: "zz-new", seal: { agreement: { label: "the agreement", mark: "2" } }, read: { ...before.one.read, agreement: { label: "the agreement", mark: "2" } } } };
    expect(documentView(before, now)).toEqual({ view: "moved", what: ["the agreement"] });
    expect(documentView(before, { ...now, stamp: "b" }).view).toBe("own");
  });

  // Join review, 28 Dec 2026: the effective date follows the agreement, and nothing in the reading said so.
  it("a value of the agreement that changed elsewhere is named, also beside an answer of one's own, but not when something else was typed for it", () => {
    fc.assert(
      fc.property(from, from, fc.constantFrom("", "1 Jan 2027"), fc.constantFrom("", "1 Jan 2027", "3 Feb 2027"), fc.boolean(), fc.boolean(), (before, now, was, is, isTyped, isPrinted) => {
        const dated = (drawn: DrawnDocument, agreed: string): DrawnDocument => {
          const { live } = drawn.one;
          const field = { ...live.state.fields.address!, value: isTyped ? "9 Sep 2027" : agreed, source: isTyped ? ("batch" as const) : ("agreement" as const) };
          const doc = isPrinted ? { ...live.doc, content: JSON.parse(JSON.stringify(live.doc.content).replaceAll('"key":"address"', '"key":"agreement.effectiveDate"')) as typeof live.doc.content } : live.doc;
          return { ...drawn, one: { ...drawn.one, live: { doc, state: { ...live.state, fields: { ...live.state.fields, "agreement.effectiveDate": field } } }, read: { wording: drawn.one.read.wording!, "agreed agreement.effectiveDate": { label: "Effective date", mark: agreed } } } };
        };
        const { view, what } = documentView(dated(read({ ...before, clause: "one", address: "ZZ 1" }, "2026-12-23T01:00:00Z"), was), dated(read({ ...now, clause: "one", address: "ZZ 1" }, "2026-12-23T02:00:00Z"), is));
        if (was !== is && isPrinted && !isTyped) expect({ view, what }).toEqual({ view: "moved", what: ["Effective date"] });
        if (was === is || isTyped) expect(view).toBe(before.answer === now.answer ? "seen" : "own");
      }),
    );
  });

  it("another list of resolutions, or another agreement, is this person's own doing, and does not hide what somebody else changed", () => {
    fc.assert(
      fc.property(from, from, fc.boolean(), (before, now, agreement) => {
        const part = (label: string) => ({ label, mark: label });
        const with_ = (drawn: DrawnDocument, stamp: string, more: object, id: string): DrawnDocument => ({ stamp, one: { ...drawn.one, read: { ...drawn.one.read, ...more }, ...(agreement ? { agreementId: id } : { resolutions: { subject: "", items: [{ id, kind: "CUSTOM", heading: id, body: id }], problems: {}, takesSubject: true, leftOut: [] } }) } });
        const a = with_(read(before, "2026-12-23T01:00:00Z"), "1", agreement ? { agreement: part("one") } : { "clause one": part("one") }, "one");
        const b = with_(read(now, "2026-12-23T02:00:00Z"), "2", agreement ? { agreement: part("two") } : { "clause two": part("two"), "record more": part("ZZ more") }, "two");
        const others = [...(before.clause !== now.clause ? ["the standard wording"] : []), ...(before.address !== now.address ? ["Address"] : [])];
        const { view, what } = documentView(a, b);
        expect(what).toEqual(others);
        expect(view).toBe(others.length > 0 ? "moved" : before.answer === now.answer ? "seen" : "own");
      }),
    );
  });

  it("tells a change that nothing read by name explains: from the same answers it is nobody's here", () => {
    const one = read({ clause: "one hundred", address: "ZZ 1", answer: "a" }, "2026-12-23T01:00:00Z");
    const other = read({ clause: "nine thousand", address: "ZZ 1", answer: "a" }, "2026-12-23T01:00:00Z");
    expect(documentView(one, { ...other, one: { ...other.one, read: one.one.read } })).toEqual({ view: "moved", what: [] });
    // Another ID number behind the same mask looks the same, and is not.
    const number = read({ clause: "one hundred", address: "ZZ 1", answer: "a", number: "2" }, "2026-12-23T01:00:00Z");
    expect(documentView(one, number)).toEqual({ view: "moved", what: ["an ID number"] });
    expect(movedMessage([], "ZZ Letter for ZZ Co")).toBe("Something changed in ZZ Letter for ZZ Co. Look at it again before you generate.");
    expect(movedMessage(["the standard wording", "UEN"], "ZZ Letter")).toBe("The standard wording and the UEN changed in ZZ Letter. Look at it again before you generate.");
  });

  // Regression, 28 Dec 2026: the table said "6 not opened yet" where the bar said "7 not opened", and "2 to fill in" where the bar said "6 to settle".
  it("the bar says the words and the numbers of the overview, of every document that is not complete", () => {
    const kinds = { stopped: "Cannot be made yet", lost: "Look at your wording", failed: "Could not be read", todo: "3 to fill in", changed: "Changed since you looked", new: "Not opened yet", reading: "Checking…", done: "Complete" } as const;
    const state = fc.constantFrom(...(Object.keys(kinds) as (keyof typeof kinds)[])).map((kind): DocumentState => ({ kind, word: kinds[kind], count: kind === "todo" ? 3 : 0 }));
    fc.assert(
      fc.property(fc.array(state, { minLength: 2, maxLength: 40 }), (states) => {
        const [table, bar] = [overviewText(states), beforeGenerateText(states)];
        const parts = table.slice(table.indexOf(": ") + 2).split(", ").filter((part) => !part.endsWith(" complete"));
        if (parts.length > 0) expect(bar).toBe("Documents: " + parts.join(", "));
        expect(/ complete\.$/.test(bar)).toBe(states.every(({ kind }) => kind === "done"));
      }),
    );
    expect(beforeGenerateText([{ kind: "todo", word: "3 to fill in", count: 3 }])).toBe("3 to fill in");
  });
});

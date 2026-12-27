import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { DocumentSeal } from "@/lib/seal/document-seal";
import { sealDifferences } from "@/lib/seal/seal-differences";
import { documentView, type DrawnDocument } from "./document-view";
import { movedMessage } from "./moved-message";
import { beforeGenerateText } from "./before-generate-text";

const PARTS = ["name", "words", "value a", "value b"];
const seal = fc.record(Object.fromEntries(PARTS.map((part) => [part, fc.option(fc.record({ label: fc.constant("Label of " + part), mark: fc.constantFrom("1", "2", null) }), { nil: undefined })]))).map((parts) => Object.fromEntries(Object.entries(parts).filter(([, one]) => one)) as DocumentSeal);
// What a document is read from: the wording and one value of the record, which are nobody's here, and an answer, which is.
type From = { clause: string; address: string; answer: string; number?: string };
const from = fc.record({ clause: fc.constantFrom("one hundred", "nine thousand"), address: fc.constantFrom("ZZ 1", "ZZ 2"), answer: fc.constantFrom("a", "b") });
const read = ({ clause, address, answer, number = "1" }: From, at: string): DrawnDocument => {
  const live = { doc: { type: "doc", content: [{ type: "text", text: clause }] }, state: { fields: { address: { value: address, at }, answer: { value: answer, at } } } } as unknown as LiveDocument;
  const mark = (label: string, value: string) => ({ label, mark: value });
  return { stamp: answer, one: { templateId: "t", title: "ZZ", version: 1, seal: null, paper: { pageSize: "A4", margins: { top: 25, right: 20, bottom: 25, left: 20 } }, ids: { "officer:o1": number }, read: { wording: mark("the standard wording", clause), "record address": mark("Address", address) }, word: false, specs: [], made: live, live, record: {}, held: [], asks: [], resolutions: null, agreementId: null, lost: false, aside: [] } };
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
    expect(movedMessage([], "ZZ Letter for ZZ Co")).toBe("Something changed just now, and ZZ Letter for ZZ Co with it. Look at it again before you generate.");
    expect(movedMessage(["the standard wording", "UEN"], "ZZ Letter")).toBe("The standard wording and UEN changed just now, and ZZ Letter with it. Look at it again before you generate.");
  });

  it("says every blank and every document nobody opened before they are made, and nothing where there is none", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 100 }), fc.nat(50), fc.nat(100), (documents, blanks, unopened) => {
        const text = beforeGenerateText({ documents, open: [{ blanks, deadRefs: 0, needs: [] }], unopened });
        expect(text.includes("complete")).toBe(blanks === 0 && unopened === 0);
        expect(text.includes("still to fill in")).toBe(blanks > 0);
        expect(text.includes(blanks + " orange field")).toBe(blanks > 0);
        expect(text.includes(unopened + (unopened === 1 ? " document" : " documents") + " not opened yet")).toBe(unopened > 0);
      }),
    );
    expect(beforeGenerateText({ documents: 1, open: [{ blanks: 1, deadRefs: 0, needs: [] }], unopened: 0 })).toBe("1 orange field still to fill in.");
  });
});

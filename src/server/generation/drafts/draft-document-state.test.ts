import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { draftDocumentState } from "./draft-document-state";

const EMPTY = { masterValues: {}, companyAnswers: {}, personAnswers: {}, people: {}, own: {} };

describe("draftDocumentState", () => {
  it("tells a document somebody wrote in, one with an answer, and one with neither apart", () => {
    const state = { ...EMPTY, own: { c1: { t1: { masterValues: { bank: "ZZ Bank" } }, t2: { masterValues: { bank: " " }, people: { directors: [] } }, t3: { agreementId: "a1" } } } };
    const wording = { c1: { t2: { doc: {}, state: {} } } };
    expect(["t1", "t2", "t3"].map((id) => draftDocumentState(state, null, "c1", id))).toEqual(["answered", "open", "open"]);
    expect(["t1", "t2", "t3"].map((id) => draftDocumentState(state, wording, "c1", id))).toEqual(["answered", "edited", "open"]);
    expect(draftDocumentState(state, wording, "c2", "t1")).toBe("open");
  });

  // S1: the only person who fits and the only fee, which the server puts in, showed as "Answers saved".
  it("counts what is kept for a whole company as an answer only in a draft from before answers were kept by document", () => {
    const state = { ...EMPTY, companyAnswers: { c1: { chair: { person: "officer:1" } } }, people: { c1: { directors: ["officer:1"] } } };
    expect(draftDocumentState(state, null, "c1", "t1", true)).toBe("open");
    expect(draftDocumentState(state, null, "c1", "t1", false)).toBe("answered");
    expect(draftDocumentState({ ...state, own: { c1: { t1: { companyAnswers: { chair: { person: "officer:1" } } } } } }, null, "c1", "t1", true)).toBe("answered");
  });

  it("an answer for one document never counts for another, and one of a company counts for that company alone", () => {
    const id = fc.constantFrom("a", "b", "c", "constructor", "toString");
    fc.assert(
      fc.property(id, id, id, id, fc.boolean(), (company, template, otherCompany, otherTemplate, isWhole) => {
        const state = isWhole ? { ...EMPTY, people: { [company]: { directors: ["zz"] } } } : { ...EMPTY, own: { [company]: { [template]: { masterValues: { x: "1" } } } } };
        const counts = otherCompany === company && (isWhole || otherTemplate === template);
        expect(draftDocumentState(state, undefined, otherCompany, otherTemplate)).toBe(counts ? "answered" : "open");
      }),
    );
  });
});

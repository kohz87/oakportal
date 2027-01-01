import { describe, expect, it } from "vitest";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";
import { personAnswerProblems } from "@/server/generation/person-answers/person-answer-problems";
import { setPersonAnswer } from "./set-person-answer";
import type { Party } from "@/lib/templates/party/party-types";
import { partyRule } from "@/lib/templates/party/party-rule";
import { documentAnswers } from "./document-answers";
import { wizardStateFromDraft } from "./wizard-draft-state";
import { INITIAL_WIZARD_STATE } from "./wizard-types";

const at = { companyId: "c1", templateId: "t1" };
const about = { section: "repeat.directors", personKey: "mei ling tan", fieldKey: "shares" };
const sections: PersonQuestionSection[] = [
  {
    section: "repeat.directors",
    label: "Directors",
    rule: partyRule("repeat.directors")!,
    fields: [{ key: "shares", label: "Shares transferred", type: "number", required: true, totalOf: null }],
    companies: [{ companyId: "c1", companyName: "Kopi Lane Holdings Pte Ltd", officers: [], shareholders: [] }],
    usedBy: [{ templateId: "t1", sections: null, fields: [] }],
  },
];

const mei: Party = { key: "mei ling tan", name: "Mei Ling Tan", roles: ["Director"], sources: ["officers"], corporate: false };
const chosen = () => [mei];

describe("answers about each person in the wizard", () => {
  it("sets one answer and leaves the rest as they were, and removes a blank one", () => {
    const first = setPersonAnswer(INITIAL_WIZARD_STATE, at, about, "10");
    expect(first.own).toEqual({ c1: { t1: { personAnswers: { "repeat.directors": { "mei ling tan": { shares: "10" } } } } } });
    const other = setPersonAnswer(first, { ...at, templateId: "t2" }, about, "5");
    expect(other.own.c1!.t1).toBe(first.own.c1!.t1);
    expect(documentAnswers(other, { ...at, templateId: "t2" }).personAnswers).toEqual({ "repeat.directors": { "mei ling tan": { shares: "5" } } });
    // Blank on purpose, also where a shared answer from before stands under it.
    const shared = { ...INITIAL_WIZARD_STATE, personAnswers: { c1: { "repeat.directors": { "mei ling tan": { shares: "10" } } } } };
    expect(documentAnswers(setPersonAnswer(shared, at, about, ""), at).personAnswers).toEqual({ "repeat.directors": { "mei ling tan": {} } });
  });

  it("lists what is still wrong, by company, in plain words", () => {
    expect(personAnswerProblems(sections, {}, {}, chosen).map((problem) => [problem.companyName, problem.message])).toEqual([
      ["Kopi Lane Holdings Pte Ltd", "Missing for Mei Ling Tan (Directors): Shares transferred."],
    ]);
    expect(personAnswerProblems(sections, { c1: documentAnswers(setPersonAnswer(INITIAL_WIZARD_STATE, at, about, "10"), at).personAnswers }, {}, chosen)).toEqual([]);
  });

  it("keeps the answers of a resumed draft only for companies that still exist", () => {
    const saved = { step: 3, templateIds: [], companyIds: ["c1", "gone"], category: "All", query: "", masterValues: {}, personAnswers: { c1: { a: { b: { c: "d" } } }, gone: { a: { b: { c: "d" } } } } };
    const state = wizardStateFromDraft(saved, [], [{ id: "c1", name: "Kopi Lane Holdings Pte Ltd", uen: "201812345K" }]);
    expect(Object.keys(state.personAnswers)).toEqual(["c1"]);
    expect(wizardStateFromDraft({ ...saved, personAnswers: undefined }, [], []).personAnswers).toEqual({});
  });
});

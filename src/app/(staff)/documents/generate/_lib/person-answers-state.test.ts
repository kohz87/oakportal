import { describe, expect, it } from "vitest";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";
import { personAnswerProblems } from "./person-answer-problems";
import { setPersonAnswer } from "./set-person-answer";
import type { Party } from "@/lib/templates/party/party-types";
import { partyRule } from "@/lib/templates/party/party-rule";
import { peoplePayload } from "./people-payload";
import { wizardStateFromDraft } from "./wizard-draft-state";

const at = { companyId: "c1", section: "repeat.directors", personKey: "mei ling tan", fieldKey: "shares" };
const sections: PersonQuestionSection[] = [
  {
    section: "repeat.directors",
    label: "Directors",
    rule: partyRule("repeat.directors")!,
    fields: [{ key: "shares", label: "Shares transferred", type: "number", required: true, totalOf: null }],
    companies: [{ companyId: "c1", companyName: "Kopi Lane Holdings Pte Ltd", officers: [], shareholders: [] }],
    usedBy: [{ templateId: "t1", sections: null }],
  },
];

const mei: Party = { key: "mei ling tan", name: "Mei Ling Tan", roles: ["Director"], sources: ["officers"], corporate: false };
const chosen = () => [mei];

describe("answers about each person in the wizard", () => {
  it("sets one answer and leaves the rest as they were, and removes a blank one", () => {
    const first = setPersonAnswer({}, at, "10");
    expect(first).toEqual({ c1: { "repeat.directors": { "mei ling tan": { shares: "10" } } } });
    const other = setPersonAnswer(first, { ...at, companyId: "c2" }, "5");
    expect(other.c1).toBe(first.c1);
    expect(other.c2).toEqual({ "repeat.directors": { "mei ling tan": { shares: "5" } } });
    expect(setPersonAnswer(first, at, "")).toEqual({ c1: { "repeat.directors": { "mei ling tan": {} } } });
  });

  it("lists what is still wrong, by company, in plain words", () => {
    expect(personAnswerProblems(sections, {}, {}, chosen).map((problem) => [problem.companyName, problem.message])).toEqual([
      ["Kopi Lane Holdings Pte Ltd", "Missing for Mei Ling Tan (Directors): Shares transferred."],
    ]);
    expect(personAnswerProblems(sections, setPersonAnswer({}, at, "10"), {}, chosen)).toEqual([]);
  });

  it("keeps the answers of a resumed draft only for companies that still exist", () => {
    const saved = { step: 3, templateIds: [], companyIds: ["c1", "gone"], category: "All", query: "", masterValues: {}, personAnswers: { c1: { a: { b: { c: "d" } } }, gone: { a: { b: { c: "d" } } } } };
    const state = wizardStateFromDraft(saved, [], [{ id: "c1", name: "Kopi Lane Holdings Pte Ltd", uen: "201812345K" }]);
    expect(Object.keys(state.personAnswers)).toEqual(["c1"]);
    expect(wizardStateFromDraft({ ...saved, personAnswers: undefined }, [], []).personAnswers).toEqual({});
  });

  it("sends every list shown, also one nobody touched or picked, and nothing for lists no longer asked", () => {
    expect(peoplePayload(["c1", "c2"], sections, chosen)).toEqual({ c1: { "repeat.directors": ["mei ling tan"] }, c2: {} });
    expect(peoplePayload(["c1"], sections, () => [])).toEqual({ c1: { "repeat.directors": [] } });
  });
});

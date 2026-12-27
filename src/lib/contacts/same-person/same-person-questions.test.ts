import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { groupSamePerson } from "../group-same-person";
import type { PersonEntry } from "./person-entry";
import { samePersonQuestions } from "./same-person-questions";
import { whyNotOnePerson } from "./why-not-one-person";

const entry = (key: string, more: Partial<PersonEntry> = {}): PersonEntry => ({ numbers: more.numberKey ? [{ hash: more.numberKey, said: "ID ending 567D" }] : [], key, what: key.startsWith("officer") ? "Director" : "Shareholder", name: "ZZ Mei Tan", contactId: null, numberKey: null, nationalities: [], kind: null, ...more });
const asked = (...entries: PersonEntry[]) => samePersonQuestions(entries).map(({ text, mergeOnly }) => text + (mergeOnly ? " MERGE" : ""));

describe("what a company's page asks about two of its people", () => {
  // Counterexamples found (review): two people with short numbers were "both recorded by name only", and two numbers that end alike "written differently".
  it("says what each is and holds, and only what is true", () => {
    expect(asked(entry("officer:1", { numberKey: "n1" }), entry("shareholder:1", { name: "TAN, Mei ZZ" }))).toEqual(["The name ZZ Mei Tan is here twice: Director, ID ending 567D; Shareholder, no ID number."]);
    expect(asked(entry("officer:1"), entry("shareholder:1"))).toEqual(["The name ZZ Mei Tan is here twice: Director, no ID number; Shareholder, no ID number."]);
    const short = { numbers: [{ hash: "a", said: "an ID number that can't be compared" }] };
    expect(asked(entry("officer:1", short), entry("shareholder:1", short))).toEqual(["The name ZZ Mei Tan is here twice: Director, an ID number that can't be compared; Shareholder, an ID number that can't be compared."]);
    expect(asked(entry("officer:1", { contactId: "c1" }), entry("shareholder:1", { contactId: "c2" }))).toEqual(["The name ZZ Mei Tan is here twice: Director, no ID number; Shareholder, no ID number. MERGE"]);
  });

  it("asks nothing where the record decides: one person already, another name, number, nationality or kind", () => {
    expect(asked(entry("officer:1", { contactId: "c1" }), entry("shareholder:1", { contactId: "c1" }))).toEqual([]);
    expect(asked(entry("officer:1"), entry("shareholder:1", { name: "ZZ Lim" }))).toEqual([]);
    expect(asked(entry("officer:1", { numberKey: "n1" }), entry("shareholder:1", { numberKey: "n2" }))).toEqual([]);
    expect(asked(entry("officer:1", { numbers: [{ hash: "a", said: "" }] }), entry("shareholder:1", { numbers: [{ hash: "b", said: "" }] }))).toEqual([]);
    expect(asked(entry("officer:1", { contactId: "c1", numberKey: "n1" }), entry("shareholder:1", { contactId: "c2", numberKey: "n1" }))).toEqual([]);
    expect(asked(entry("officer:1", { nationalities: ["Singaporean"] }), entry("shareholder:1", { nationalities: ["Malaysia"] }))).toEqual([]);
    expect(asked(entry("officer:1", { nationalities: ["Singaporean"] }), entry("shareholder:1", { nationalities: ["Singapore"] }))).toHaveLength(1);
    expect(asked(entry("officer:1", { kind: "person" }), entry("shareholder:1", { kind: "company" }))).toEqual([]);
  });

  // Each pair asked about is one that nothing decides, and saying yes to every question leaves nothing to ask that a yes could still answer.
  it("comes to an end: a yes to each question that can be answered leaves none of them", () => {
    const some = fc.array(
      fc.record({ name: fc.constantFrom("ZZ Mei Tan", "Tan Mei ZZ", "ZZ Lim"), contactId: fc.constantFrom(null, null, "c1", "c2"), numberKey: fc.constantFrom(null, null, "n1", "n2"), nationalities: fc.constantFrom<string[]>([], ["Singapore"], ["Malaysia"]) }),
      { maxLength: 6 },
    );
    fc.assert(
      fc.property(some, (all) => {
        let now = all.map((one, i) => entry((i % 2 ? "shareholder:" : "officer:") + i, one));
        for (let yes = 0; yes <= all.length; yes += 1) {
          const question = samePersonQuestions(now).find(({ mergeOnly }) => !mergeOnly);
          if (!question) return;
          const [one, two] = question.keys.map((key) => groupSamePerson(now).find((group) => group.some((each) => each.key === key))!);
          expect(whyNotOnePerson(one!, two!)).toBeNull();
          expect([one!, two!].some((entries) => entries.every(({ numberKey }) => !numberKey))).toBe(true);
          const joined = [...one!, ...two!];
          const contactId = joined.find((each) => each.contactId)?.contactId ?? "made" + yes;
          now = now.map((each) => (joined.some(({ key }) => key === each.key) ? { ...each, contactId } : each));
        }
        expect(samePersonQuestions(now).filter(({ mergeOnly }) => !mergeOnly)).toEqual([]);
      }),
    );
  });
});
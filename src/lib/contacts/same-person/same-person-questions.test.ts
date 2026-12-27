import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { groupSamePerson } from "../group-same-person";
import type { PersonEntry } from "./person-entry";
import { samePersonQuestions } from "./same-person-questions";
import { whyNotOnePerson } from "./why-not-one-person";

// numberKey alone stands for a number that counts.
const entry = (key: string, more: Partial<PersonEntry> = {}): PersonEntry => ({ numbers: more.numberKey ? [{ hash: more.numberKey, last4: more.numberKey + "zz", isJudged: true }] : [], key, what: key.startsWith("officer") ? "Director" : "Shareholder", name: "ZZ Mei Tan", contactId: null, numberKey: null, nationalities: [], kind: null, ...more });
const asked = (...entries: PersonEntry[]) => samePersonQuestions(entries).map(({ text, mergeOnly, notSame }) => text + (mergeOnly ? " MERGE" : "") + (notSame ? " NOT ASKED" : ""));

describe("what a company's page asks about two of its people", () => {
  it("says what each is, and which is recorded by name only", () => {
    expect(asked(entry("officer:1", { numberKey: "n1" }), entry("shareholder:1", { name: "TAN, Mei ZZ" }))).toEqual(["ZZ Mei Tan is here twice: Director, and Shareholder recorded by name only."]);
    expect(asked(entry("officer:1"), entry("shareholder:1"))).toEqual(["ZZ Mei Tan is here twice: Director, and Shareholder, both recorded by name only."]);
    expect(asked(entry("officer:1", { contactId: "c1" }), entry("shareholder:1", { contactId: "c2" }))).toEqual(["ZZ Mei Tan is here twice: Director, and Shareholder. MERGE"]);
  });

  it("asks nothing where the record decides: one person already, another name, nationality or kind, or two contacts with other numbers", () => {
    expect(asked(entry("officer:1", { contactId: "c1" }), entry("shareholder:1", { contactId: "c1" }))).toEqual([]);
    expect(asked(entry("officer:1"), entry("shareholder:1", { name: "ZZ Lim" }))).toEqual([]);
    expect(asked(entry("officer:1", { contactId: "c1", numberKey: "n1" }), entry("shareholder:1", { contactId: "c2", numberKey: "n2" }))).toEqual([]);
    expect(asked(entry("officer:1", { nationalities: ["Singaporean"] }), entry("shareholder:1", { nationalities: ["Malaysia"] }))).toEqual([]);
    expect(asked(entry("officer:1", { nationalities: ["Singaporean"] }), entry("shareholder:1", { nationalities: ["Singapore"] }))).toHaveLength(1);
    expect(asked(entry("officer:1", { kind: "person" }), entry("shareholder:1", { kind: "company" }))).toEqual([]);
  });

  // Counterexample found (review, M5): two people with short numbers that differ were "both recorded by name only", and a yes joined them.
  it("never says “by name only” of a number that is there, and says what the numbers say of each other", () => {
    const short = (hash: string, last4: string | null = null) => ({ numbers: [{ hash, last4, isJudged: false }] });
    const twice = "ZZ Mei Tan is here twice: Director, and Shareholder";
    expect(asked(entry("officer:1", short("a")), entry("shareholder:1", short("b")))).toEqual([twice + ". Their ID numbers are not the same. NOT ASKED"]);
    expect(asked(entry("officer:1", { numberKey: "n1" }), entry("shareholder:1", { numberKey: "n2" }))).toEqual([twice + ". Their ID numbers are not the same. NOT ASKED"]);
    expect(asked(entry("officer:1", short("a", "567D")), entry("shareholder:1", short("b", "567D")))).toEqual([twice + ". Their ID numbers are written differently."]);
    expect(asked(entry("officer:1", short("a")), entry("shareholder:1", short("a")))).toEqual([twice + ". The same is recorded as the ID number of both."]);
    expect(asked(entry("officer:1", short("a")), entry("shareholder:1"))).toEqual([twice + " recorded by name only."]);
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
          const question = samePersonQuestions(now).find(({ mergeOnly, notSame }) => !mergeOnly && !notSame);
          if (!question) return;
          const [one, two] = question.keys.map((key) => groupSamePerson(now).find((group) => group.some((each) => each.key === key))!);
          expect(whyNotOnePerson(one!, two!)).toBeNull();
          const joined = [...one!, ...two!];
          const contactId = joined.find((each) => each.contactId)?.contactId ?? "made" + yes;
          now = now.map((each) => (joined.some(({ key }) => key === each.key) ? { ...each, contactId } : each));
        }
        expect(samePersonQuestions(now).filter(({ mergeOnly, notSame }) => !mergeOnly && !notSame)).toEqual([]);
      }),
    );
  });
});

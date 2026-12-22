import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { FIELD_TYPES, type FieldSpec } from "@/lib/templates/fields/field-spec";
import { PERSON_GROUPS, type CompanyFee, type CompanyPerson, type CompanySource, type PersonHeading } from "./company-answer-types";
import { currentCompanyAnswer } from "./current-company-answer";
import { defaultCompanyAnswer } from "./default-company-answer";
import { peopleForQuestion } from "./people-for-question";
import { personOptionLabels } from "./person-option-labels";
import { splitCompanyQuestions } from "./split-company-questions";

const headings: PersonHeading[] = ["directors", "secretaries", "shareholders", "officers", "contacts"];
const specs = fc.uniqueArray(
  fc.record({
    key: fc.constantFrom("nominee", "nominee.name", "nominee.address", "nominee.idNumber", "nominee.fee", "director.name", "director.role", "bank", "custom.a.name", "custom.a.email"),
    type: fc.constantFrom(...FIELD_TYPES),
    groups: fc.subarray([...PERSON_GROUPS, "unknown"]),
  }),
  { selector: (row) => row.key },
).map((rows) => rows.map((row): FieldSpec => ({ key: row.key, label: row.key, type: row.type, choices: row.groups.map((value) => ({ value, label: value })), source: "set" })));
const people = fc.uniqueArray(
  fc.record({ key: fc.integer({ min: 0, max: 40 }).map((n) => "officer:" + n), name: fc.constantFrom("ZZ Tan", "ZZ Lim"), headings: fc.subarray(headings, { minLength: 1 }), corporate: fc.boolean(), detail: fc.constantFrom("", "S••••123A") }),
  { selector: (person) => person.key, maxLength: 8 },
);
const question = fc.record({ groups: fc.subarray([...PERSON_GROUPS]), peopleOnly: fc.boolean() });

describe("company questions", () => {
  it("puts every value in exactly one place: shared, a question, or one person's detail", () => {
    fc.assert(
      fc.property(specs, (list) => {
        const { shared, questions } = splitCompanyQuestions(list);
        const details = questions.flatMap((item) => (item.type === "person" ? item.details.map((spec) => spec.key) : []));
        const placed = [...shared.map((spec) => spec.key), ...questions.map((item) => item.key), ...details];
        expect(placed.sort()).toEqual(list.map((spec) => spec.key).sort());
      }),
    );
  });

  it("offers each person once, under a heading they fit and the template allows, and no company where only a person can act", () => {
    fc.assert(
      fc.property(question, people, (asked, list) => {
        const offered = peopleForQuestion(asked, list).flatMap((group) => group.people.map((person) => ({ person, heading: group.heading })));
        expect(new Set(offered.map((row) => row.person.key)).size).toBe(offered.length);
        for (const { person, heading } of offered) {
          expect(person.headings).toContain(heading);
          if (asked.groups.length > 0) expect(asked.groups).toContain(heading);
          if (asked.peopleOnly) expect(person.corporate).toBe(false);
        }
        const fits = (person: CompanyPerson) => !(asked.peopleOnly && person.corporate) && (asked.groups.length === 0 || person.headings.some((heading) => (asked.groups as PersonHeading[]).includes(heading)));
        expect(offered.length).toBe(list.filter(fits).length);
      }),
    );
  });

  it("gives every person their own line, even with one name and nothing to tell them apart", () => {
    fc.assert(
      fc.property(people, (list) => {
        const labels = personOptionLabels(list);
        expect(labels.size).toBe(list.length);
        expect(new Set(labels.values()).size).toBe(list.length);
      }),
    );
  });

  it("starts only with an answer that holds, and only when there is one candidate", () => {
    fc.assert(
      fc.property(question, people, fc.boolean(), (asked, list, contactsHidden) => {
        const spec = { key: "k", label: "K", type: "person" as const, details: [], ...asked };
        const source = { people: list, contactsHidden, fees: null };
        const start = defaultCompanyAnswer(spec, source);
        const offered = peopleForQuestion(asked, list).flatMap((group) => group.people);
        if (offered.length !== 1) expect(start).toBeUndefined();
        if (start) expect(currentCompanyAnswer(spec, source, start, {})).toEqual(start);
      }),
    );
  });
});

describe("splitCompanyQuestions", () => {
  const spec = (key: string, type: FieldSpec["type"], choices: string[] = []): FieldSpec => ({ key, label: key, type, choices: choices.map((value) => ({ value, label: value })), source: "set" });

  it("gives one pick the person's other details, and leaves a yes or no and a fee beside them alone", () => {
    const { shared, questions } = splitCompanyQuestions([spec("nominee", "boolean"), spec("nominee.name", "person", ["directors"]), spec("nominee.address", "text"), spec("nominee.fee", "fee", ["Nominee director service"])]);
    expect(shared.map((item) => item.key)).toEqual(["nominee"]);
    expect(questions).toMatchObject([
      { key: "nominee.name", type: "person", groups: ["directors"], peopleOnly: true, details: [{ key: "nominee.address" }] },
      { key: "nominee.fee", type: "fee", service: "Nominee director service" },
    ]);
  });
});

describe("defaultCompanyAnswer for a fee", () => {
  const fee = (id: string, service: string, fixed = true): CompanyFee => ({ id, label: id, service, family: "ZZ Family", fixed, amount: fixed ? "S$1.00" : null });
  const source = (fees: CompanyFee[] | null): Pick<CompanySource, "people" | "contactsHidden" | "fees"> => ({ people: [], contactsHidden: false, fees });
  const asked = (service: string | null) => ({ key: "f", label: "Fee", type: "fee" as const, service });

  it("fills the named service's single fixed fee, whatever the case", () => {
    expect(defaultCompanyAnswer(asked("nominee DIRECTOR"), source([fee("a", "Nominee director"), fee("b", "Payroll")]))).toEqual({ fee: "a" });
  });

  it("fills nothing without a named service, with two fees, a tiered fee, or fees that may not be seen", () => {
    expect(defaultCompanyAnswer(asked(null), source([fee("a", "Payroll")]))).toBeUndefined();
    expect(defaultCompanyAnswer(asked("Payroll"), source([fee("a", "Payroll"), fee("b", "Payroll")]))).toBeUndefined();
    expect(defaultCompanyAnswer(asked("Payroll"), source([fee("a", "Payroll", false)]))).toBeUndefined();
    expect(defaultCompanyAnswer(asked("Payroll"), source(null))).toBeUndefined();
  });
});

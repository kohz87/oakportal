import { describe, expect, it } from "vitest";
import type { CompanyQuestion, CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import { companyAnswerState } from "./company-answer-state";
import { sessionCompanyAnswers } from "./session-company-answers";
import { toggleCompany } from "./toggle-company";
import { withDefaultAnswers } from "./with-default-answers";

const person: CompanyQuestion = { key: "nominee.name", label: "Nominee", type: "person", groups: ["directors"], peopleOnly: true, details: [] };
const fee: CompanyQuestion = { key: "nominee.fee", label: "Yearly fee", type: "fee", service: null };
const asks = (question: CompanyQuestion) => () => ({ questions: [question], printed: new Set([question.key]) });
const director = (key: string) => ({ key, name: "ZZ Tan", headings: ["directors" as const], corporate: false, detail: "" });
const source = (id: string, people = [director("officer:" + id)]): CompanySource => ({ companyId: id, companyName: "ZZ " + id, people, contactsHidden: false, fees: [] });

describe("company answers in the wizard", () => {
  it("fills the only person who fits, per company, and leaves an answer already given alone", () => {
    const sources = [source("a"), source("b", [director("officer:b1"), director("officer:b2")]), source("c")];
    const answers = withDefaultAnswers({ c: { "nominee.name": { none: true } } }, [person], sources);
    expect(answers).toEqual({ a: { "nominee.name": { person: "officer:a", origin: "listed" } }, c: { "nominee.name": { none: true } } });
    expect(withDefaultAnswers(answers, [person], sources)).toBe(answers);
  });

  it("clears what was picked for a company when it is unticked, and keeps the others", () => {
    const state = { companyIds: ["a", "b"], sectionTicks: { batch: { t1: { s1: true } }, companies: { a: { t1: { s1: false } }, b: { t1: { s2: true } } } }, companyAnswers: { a: { "nominee.name": { person: "officer:a" } }, b: { "nominee.name": { person: "officer:b" } } } };
    const after = toggleCompany(state, "a");
    expect(after).toEqual({ companyIds: ["b"], companyAnswers: { b: state.companyAnswers.b }, sectionTicks: { batch: { t1: { s1: true } }, companies: { b: { t1: { s2: true } } } } });
    expect(toggleCompany(after, "a").companyAnswers).toEqual({ b: state.companyAnswers.b });
  });

  it("says where a person was found when an older draft does not, and drops a listed pick who has left", () => {
    const contacts = { "contact:c1": { corporate: false } };
    const sent = (answer: object, people = [director("officer:a"), director("contact:l1")]) => companyAnswerState({ a: { "nominee.name": answer as never } }, asks(person), [source("a", people)], contacts).payload;
    expect(sent({ person: "officer:a" })).toEqual({ a: { "nominee.name": { person: "officer:a", origin: "listed" } } });
    expect(sent({ person: "contact:c1" })).toEqual({ a: { "nominee.name": { person: "contact:c1", origin: "other" } } });
    expect(sent({ person: "contact:c1", origin: "other" })).toEqual({ a: { "nominee.name": { person: "contact:c1", origin: "other" } } });
    // Regression: a director linked to a contact who had resigned was still sent, because a search had found the same contact.
    expect(sent({ person: "contact:c1", origin: "listed" })).toEqual({});
  });

  it("never sends a person who is another company's, and says the question is empty", () => {
    const result = companyAnswerState({ a: { "nominee.name": { person: "officer:b" } } }, asks(person), [source("a")], {});
    expect(result).toEqual({ payload: {}, problems: [], missing: ["Nominee (ZZ a)"] });
  });

  it("does not send, check or miss what a company's sections leave out, and keeps it typed", () => {
    const address = { key: "nominee.address", label: "Address", type: "date" as const, choices: [], source: "set" as const };
    const full: CompanyQuestion = { ...person, type: "person", details: [address] } as CompanyQuestion;
    const answers = { a: { "nominee.name": { text: "ZZ Nora", details: { "nominee.address": "not a date" } }, "nominee.fee": { text: "lots" } } };
    const nothing = companyAnswerState(answers, () => ({ questions: [], printed: new Set() }), [source("a")], {});
    expect(nothing).toEqual({ payload: {}, problems: [], missing: [] });
    const nameOnly = companyAnswerState(answers, asks({ ...full, details: [] } as CompanyQuestion), [source("a")], {});
    expect(nameOnly).toEqual({ payload: { a: { "nominee.name": { text: "ZZ Nora" } } }, problems: [], missing: [] });
    expect(companyAnswerState(answers, asks(full), [source("a")], {}).problems.map((problem) => problem.key)).toEqual(["nominee.address"]);
    // A question that only decides a section may stay empty.
    expect(companyAnswerState({}, () => ({ questions: [person], printed: new Set() }), [source("a")], {}).missing).toEqual([]);
  });

  it("refuses a typed amount that is not one", () => {
    const result = companyAnswerState({ a: { "nominee.fee": { text: "lots" } } }, asks(fee), [source("a")], {});
    expect(result.problems).toEqual([{ companyId: "a", question: "nominee.fee", key: "nominee.fee", label: "Yearly fee (ZZ a)", message: "Enter a number." }]);
  });

  it("keeps nothing typed in the browser tab", () => {
    expect(sessionCompanyAnswers({ a: { x: { text: "S1234567D", details: { y: "S1234567D" } }, z: { fee: "f1" } } })).toEqual({ a: { z: { fee: "f1" } } });
    // A changed record value is neither, so it is still there after a refresh; an ID number typed in one is not.
    const changed = { a: { "company.registeredAddress": { text: "2 ZZ Quay" }, "company.incorporationDate": { text: "2020-02-29" } } };
    expect(sessionCompanyAnswers(changed)).toEqual(changed);
    // One too long for a batch would make the whole batch unreadable after a refresh, so only it is lost.
    const long = { text: "Z".repeat(501) };
    expect(sessionCompanyAnswers({ a: { ...changed.a, "company.registeredAddress": long } })).toEqual({ a: Object.fromEntries(Object.entries(changed.a).filter(([key]) => key !== "company.registeredAddress")) });
    expect(sessionCompanyAnswers({ a: { "company.name": { text: "ZZ S1234567D" }, "company.uen": { text: "ZZ" } } })).toEqual({ a: {} });
  });
});

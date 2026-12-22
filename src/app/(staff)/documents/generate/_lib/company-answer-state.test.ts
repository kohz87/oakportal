import { describe, expect, it } from "vitest";
import type { CompanyQuestion, CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import { companyAnswerState } from "./company-answer-state";
import { sessionCompanyAnswers } from "./session-company-answers";
import { toggleCompany } from "./toggle-company";
import { withDefaultAnswers } from "./with-default-answers";

const person: CompanyQuestion = { key: "nominee.name", label: "Nominee", type: "person", groups: ["directors"], peopleOnly: true, details: [] };
const fee: CompanyQuestion = { key: "nominee.fee", label: "Yearly fee", type: "fee", service: null };
const director = (key: string) => ({ key, name: "ZZ Tan", headings: ["directors" as const], corporate: false, detail: "" });
const source = (id: string, people = [director("officer:" + id)]): CompanySource => ({ companyId: id, companyName: "ZZ " + id, people, contactsHidden: false, fees: [] });

describe("company answers in the wizard", () => {
  it("fills the only person who fits, per company, and leaves an answer already given alone", () => {
    const sources = [source("a"), source("b", [director("officer:b1"), director("officer:b2")]), source("c")];
    const answers = withDefaultAnswers({ c: { "nominee.name": { none: true } } }, [person], sources);
    expect(answers).toEqual({ a: { "nominee.name": { person: "officer:a" } }, c: { "nominee.name": { none: true } } });
    expect(withDefaultAnswers(answers, [person], sources)).toBe(answers);
  });

  it("clears what was picked for a company when it is unticked, and keeps the others", () => {
    const state = { companyIds: ["a", "b"], companyAnswers: { a: { "nominee.name": { person: "officer:a" } }, b: { "nominee.name": { person: "officer:b" } } } };
    const after = toggleCompany(state, "a");
    expect(after).toEqual({ companyIds: ["b"], companyAnswers: { b: state.companyAnswers.b } });
    expect(toggleCompany(after, "a").companyAnswers).toEqual({ b: state.companyAnswers.b });
  });

  it("never sends a person who is another company's, and says the question is empty", () => {
    const result = companyAnswerState({ a: { "nominee.name": { person: "officer:b" } } }, [person], [source("a")], {});
    expect(result).toEqual({ payload: {}, problems: [], missing: ["Nominee (ZZ a)"] });
  });

  it("refuses a typed amount that is not one", () => {
    const result = companyAnswerState({ a: { "nominee.fee": { text: "lots" } } }, [fee], [source("a")], {});
    expect(result.problems).toEqual([{ companyId: "a", key: "nominee.fee", label: "Yearly fee (ZZ a)", message: "Enter a number." }]);
  });

  it("keeps nothing typed in the browser tab", () => {
    expect(sessionCompanyAnswers({ a: { x: { text: "S1234567D", details: { y: "S1234567D" } }, z: { fee: "f1" } } })).toEqual({ a: { z: { fee: "f1" } } });
  });
});

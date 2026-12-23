import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("../actions/search-party-contacts-action", () => ({ searchPartyContactsAction: vi.fn() }));

import type { CompanyAnswer, CompanyQuestion, CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import type { ConfigureDetails } from "@/server/generation/sources/load-configure-details";
import { CompanyAnswersCard } from "./CompanyAnswersCard";

const PERSON: CompanyQuestion = {
  key: "nominee.name", label: "Nominee's name", type: "person", groups: [], peopleOnly: false,
  details: [{ key: "nominee.address", label: "Nominee's address", type: "text", choices: [], source: "inferred" }],
};
const FEE: CompanyQuestion = { key: "nominee.fee", label: "Yearly fee", type: "fee", service: null };
const SOURCE: CompanySource = {
  companyId: "c1", companyName: "ZZ UX TEST Kopi", contactsHidden: false,
  people: [
    { key: "officer:1", name: "ZZ Tan", headings: ["directors"], corporate: false, detail: "S••••123A" },
    { key: "officer:2", name: "ZZ Tan", headings: ["secretaries"], corporate: false, detail: "S••••456B" },
  ],
  fees: [{ id: "f1", label: "Nominee director service, S$2,400 a year", service: "Nominee director service", family: "ZZ", fixed: true, amount: "S$2,400.00" }, { id: "f2", label: "Payroll, priced by quantity", service: "Payroll", family: "ZZ", fixed: false, amount: null }],
};
const show = (question: CompanyQuestion, answer?: CompanyAnswer, source = SOURCE, details: ConfigureDetails = {}) =>
  renderToStaticMarkup(<CompanyAnswersCard questionsOf={() => [question]} asked sources={[source]} answers={answer ? { c1: { [question.key]: answer } } : {}} contacts={{}} problems={[]} details={details} loading={false} error={null} onAnswer={() => {}} />);

describe("CompanyAnswersCard", () => {
  it("lists the company's people under their headings, two of one name apart, with Someone else last", () => {
    const html = show(PERSON);
    expect(html).toContain('<optgroup label="Directors"><option value="officer:1">ZZ Tan · S••••123A</option>');
    expect(html).toContain('<optgroup label="Secretaries"><option value="officer:2">ZZ Tan · S••••456B</option>');
    expect(html).toContain('<option value="other">Someone else</option></select>');
    expect(html).not.toContain("Search contacts");
  });

  it("says what a pick fills in, with the values once they are known, and asks for it when a name is typed instead", () => {
    expect(show(PERSON, { person: "officer:1" })).toContain("Also fills in: Nominee&#x27;s address.");
    const picked = (address: string) => show(PERSON, { person: "officer:1" }, SOURCE, { c1: { missing: [], people: { "nominee.address": address }, record: [] } });
    expect(picked("1 ZZ Road\nSingapore 048616")).toContain("Address: 1 ZZ Road, Singapore 048616<");
    expect(picked(" ")).toContain("Address: none on record<");
    const typed = show(PERSON, { text: "ZZ Nora" });
    expect(typed).toContain("Search contacts");
    expect(typed).toContain('name="company-c1-nominee.name-nominee.address"');
  });

  it("offers no contact search to someone who may not read contacts", () => {
    expect(show(PERSON, { text: "" }, { ...SOURCE, contactsHidden: true })).not.toContain("Search contacts");
  });

  it("lists fees, a tiered one unpickable, and always lets another amount be typed", () => {
    const html = show(FEE);
    expect(html).toContain("Nominee director service, S$2,400 a year");
    expect(html).toContain('<option value="f2" disabled="">Payroll, priced by quantity</option>');
    expect(html).toContain("Type another amount");
  });

  it("is a plain amount box when fees may not be seen or there are none", () => {
    for (const fees of [null, []]) {
      const html = show(FEE, undefined, { ...SOURCE, fees });
      expect(html).not.toContain("<select");
      expect(html).toContain('name="company-c1-nominee.fee-typed"');
    }
  });
});

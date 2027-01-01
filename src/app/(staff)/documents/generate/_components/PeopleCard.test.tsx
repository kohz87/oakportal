import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Party } from "@/lib/templates/party/party-types";
import { partyRule } from "@/lib/templates/party/party-rule";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";
import { PeopleCard } from "./PeopleCard";

vi.mock("../actions/search-party-contacts-action", () => ({ searchPartyContactsAction: vi.fn(async () => ({ ok: true, parties: [] })) }));

const ANA: Party = { key: "officer:o1", name: "ZZ UX TEST Ana", roles: ["Director", "Secretary"], sources: ["officers"], corporate: false };
const HOLDCO: Party = { key: "shareholder:s9", name: "ZZ UX TEST Holdco Pte Ltd", roles: [], sources: ["shareholders"], corporate: true };
const SIGNATORY = { key: "authorised_signatory", label: "Authorised signatory", type: "text" as const, required: false, totalOf: null };
const AMOUNT = { key: "amount", label: "Amount payable (S$)", type: "currency" as const, required: false, totalOf: null };

// Static markup only: ticking, switching sources and typing are browser behaviour and are not covered here.
describe("PeopleCard", () => {
  const section = (tag: string, label: string, officers: Party[], shareholders: Party[] = []): PersonQuestionSection => {
  return { section: tag, label, rule: partyRule(tag)!, fields: [SIGNATORY, AMOUNT], companies: [{ companyId: "co1", companyName: "ZZ UX TEST Co", officers, shareholders }], usedBy: [{ templateId: "t1", sections: null, fields: [SIGNATORY, AMOUNT] }] };
}

  const render = (sections: PersonQuestionSection[], picks: Record<string, Party[]> = {}) => {
  return renderToStaticMarkup(
    <PeopleCard sections={sections} chosen={(_companyId, tag) => picks[tag] ?? []} answers={{}} problems={[]} loading={false} error={null} onToggle={vi.fn()} onAnswer={vi.fn()} />,
  );
}

  it("lists and asks nobody by default for a contacts section", () => {
    const html = render([section("repeat.contacts.applicant", "Applicant", [ANA])]);
    expect(html).not.toContain("Remove ZZ UX TEST Ana");
    expect(html).not.toContain("Amount payable (S$)");
  });

  it("lists each picked person once, with their posts", () => {
    const html = render([section("repeat.directors", "Directors", [ANA])], { "repeat.directors": [ANA] });
    expect(html.split("<strong>ZZ UX TEST Ana</strong>").length - 1).toBe(1);
    expect(html).toContain("Director, Secretary");
  });

  it("asks the authorised signatory question of a company only", () => {
    expect(render([section("repeat.shareholders", "Shareholders", [], [HOLDCO])], { "repeat.shareholders": [HOLDCO] })).toContain("Authorised signatory");
    expect(render([section("repeat.directors", "Directors", [ANA])], { "repeat.directors": [ANA] })).not.toContain("Authorised signatory");
  });

  it("names the section by its label, not its tag", () => {
    const html = render([section("repeat.contacts.applicant", "Applicant", [ANA])]);
    expect(html).toContain("Applicant · ZZ UX TEST Co");
    expect(html).not.toContain("Repeat contacts");
  });

  it("does not say Ready while loading or when loading failed", () => {
    const card = (loading: boolean, error: string | null) =>
      renderToStaticMarkup(<PeopleCard sections={[]} chosen={() => []} answers={{}} problems={[]} loading={loading} error={error} onToggle={vi.fn()} onAnswer={vi.fn()} />);
    expect(card(true, null)).not.toContain("Ready");
    expect(card(false, "Could not load.")).not.toContain("Ready");
    expect(card(false, "Could not load.")).toContain("Not loaded");
  });

  it("shows a wrong answer under its field, and a blank or a total at the foot", () => {
    const html = renderToStaticMarkup(
      <PeopleCard
        sections={[section("repeat.directors", "Directors", [ANA])]}
        chosen={() => [ANA]}
        answers={{ co1: { "repeat.directors": { [ANA.key]: { amount: "many" } } } }}
        problems={[]}
        answerProblems={[
          { companyId: "co1", section: "repeat.directors", key: "authorised_signatory", personKey: ANA.key, message: "Enter signatory." },
          { companyId: "co1", section: "repeat.directors", key: "amount", personKey: ANA.key, message: "Missing for Ana (Directors): Amount." },
          { companyId: "co1", section: "repeat.directors", key: "amount", message: "Amounts do not add up." },
        ]}
        loading={false}
        error={null}
        onToggle={vi.fn()}
        onAnswer={vi.fn()}
      />,
    );
    expect(html.indexOf("Missing for Ana (Directors): Amount.")).toBeLessThan(html.indexOf("</article>"));
    expect(html.split("Missing for Ana (Directors): Amount.").length - 1).toBe(1);
    expect(html.indexOf("Amounts do not add up.")).toBeGreaterThan(html.indexOf("</article>"));
    expect(html.indexOf("Enter signatory.")).toBeGreaterThan(html.indexOf("</article>"));
  });

  it("names the source choice and the list in words", () => {
    expect(render([section("repeat.contacts.applicant", "Applicant", [ANA])])).toContain('aria-label="Where to pick people from: Applicant for ZZ UX TEST Co"');
    const html = render([section("repeat.shareholders", "Shareholders", [], [HOLDCO])]);
    expect(html).toContain('aria-label="Shareholders for ZZ UX TEST Co"');
    expect(html).not.toContain("from for");
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Party } from "@/lib/templates/party/party-types";
import { partyRule } from "@/lib/templates/party/party-rule";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";
import type { OpenedCompany } from "../_lib/setup-types";
import { INITIAL_WIZARD_STATE } from "../_lib/wizard-types";
import { SetupWordPeople } from "./SetupWordPeople";

vi.mock("../actions/search-party-contacts-action", () => ({ searchPartyContactsAction: vi.fn(async () => ({ ok: true, parties: [] })) }));

const ANA: Party = { key: "officer:o1", name: "ZZ UX TEST Ana", roles: ["Director"], sources: ["officers"], corporate: false };
const ask = (key: string, label: string) => ({ key, label, type: "text" as const, required: true, totalOf: null });
const CHANGED = ask("changed", "ZZ particular changed");
const SHARES = ask("shares", "ZZ shares");
const LIST: PersonQuestionSection = {
  section: "repeat.directors",
  label: "Directors",
  rule: partyRule("repeat.directors")!,
  fields: [CHANGED, SHARES],
  companies: [{ companyId: "co1", companyName: "ZZ UX TEST Co", officers: [ANA], shareholders: [] }],
  usedBy: [{ templateId: "resolution", sections: null, fields: [] }, { templateId: "notice", sections: null, fields: [CHANGED] }, { templateId: "transfer", sections: null, fields: [SHARES] }],
};

describe("SetupWordPeople", () => {
  it("asks about a listed person only what the document's own template asks", () => {
    const company = { lists: [LIST], everyone: [ANA], documents: [], problems: [], defaults: { companyAnswers: {}, people: { "repeat.directors": [ANA.key] }, personAnswers: {} } } as unknown as OpenedCompany;
    const shown = (templateId: string) => {
      const html = renderToStaticMarkup(<SetupWordPeople at={{ companyId: "co1", templateId }} company={company} state={INITIAL_WIZARD_STATE} change={(next) => next(INITIAL_WIZARD_STATE)} problems={{}} />);
      return [html.includes(ANA.name), html.includes(CHANGED.label), html.includes(SHARES.label)];
    };
    expect(shown("resolution")).toEqual([true, false, false]);
    expect(shown("notice")).toEqual([true, true, false]);
    expect(shown("transfer")).toEqual([true, false, true]);
  });
});

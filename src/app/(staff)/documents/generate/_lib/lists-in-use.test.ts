import { describe, expect, it } from "vitest";
import { partyRule } from "@/lib/templates/party/party-rule";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";
import { asksAboutPeople } from "./asks-about-people";
import { listsInUse } from "./lists-in-use";
import type { WizardTemplate } from "./wizard-types";

const company = (companyId: string) => ({ companyId, companyName: companyId, officers: [], shareholders: [] });
const list = (usedBy: PersonQuestionSection["usedBy"]): PersonQuestionSection => ({ section: "repeat.directors", label: "Directors", rule: partyRule("repeat.directors")!, fields: [], companies: [company("c1"), company("c2")], usedBy });
const plan = (companyId: string, on: boolean) => ({ companyId, template: { id: "t" } as WizardTemplate, decisions: [{ id: "s", on, by: "default" as const, askField: null }] });

describe("the lists of people the wizard asks about", () => {
  it("are those of a section that is on, company by company, and always those of a Word template", () => {
    const companies = (usedBy: PersonQuestionSection["usedBy"]) => listsInUse([list(usedBy)], [plan("c1", true), plan("c2", false)]).flatMap((one) => one.companies.map(({ companyId }) => companyId));
    expect(companies([{ templateId: "t", sections: ["s"] }])).toEqual(["c1"]);
    expect(companies([{ templateId: "t", sections: ["other"] }])).toEqual([]);
    expect(companies([{ templateId: "t", sections: ["other"] }, { templateId: "word", sections: null }])).toEqual(["c1", "c2"]);
    expect(listsInUse([list([{ templateId: "t", sections: ["s"] }])], [plan("c1", false), plan("c2", false)])).toEqual([]);
  });

  it("are read only for a template that can have one", () => {
    const of = (repeat: "directors" | "resolutions" | null) => asksAboutPeople({ wordTemplate: false, sections: [{ attrs: { ...newSectionAttrs("s", "S", "on"), repeat } }] });
    expect([of("directors"), of("resolutions"), of(null)]).toEqual([true, false, false]);
    expect([asksAboutPeople({ wordTemplate: true }), asksAboutPeople({ wordTemplate: false })]).toEqual([true, false]);
  });
});

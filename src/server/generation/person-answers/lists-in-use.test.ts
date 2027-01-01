import { describe, expect, it } from "vitest";
import { partyRule } from "@/lib/templates/party/party-rule";
import type { PersonQuestionSection } from "./person-question-types";
import { listsInUse } from "./lists-in-use";

const company = (companyId: string) => ({ companyId, companyName: companyId, officers: [], shareholders: [] });
const list = (usedBy: PersonQuestionSection["usedBy"]): PersonQuestionSection => ({ section: "repeat.directors", label: "Directors", rule: partyRule("repeat.directors")!, fields: [], companies: [company("c1"), company("c2")], usedBy });
const plan = (companyId: string, on: boolean) => ({ companyId, template: { id: "t" }, decisions: [{ id: "s", on, by: "default" as const, askField: null }] });

describe("the lists of people the wizard asks about", () => {
  it("are those of a section that is on, company by company, and always those of a Word template", () => {
    const companies = (usedBy: PersonQuestionSection["usedBy"]) => listsInUse([list(usedBy)], [plan("c1", true), plan("c2", false)]).flatMap((one) => one.companies.map(({ companyId }) => companyId));
    expect(companies([{ templateId: "t", sections: ["s"], fields: [] }])).toEqual(["c1"]);
    expect(companies([{ templateId: "t", sections: ["other"], fields: [] }])).toEqual([]);
    expect(companies([{ templateId: "t", sections: ["other"], fields: [] }, { templateId: "word", sections: null, fields: [] }])).toEqual(["c1", "c2"]);
    expect(listsInUse([list([{ templateId: "t", sections: ["s"], fields: [] }])], [plan("c1", false), plan("c2", false)])).toEqual([]);
  });
});

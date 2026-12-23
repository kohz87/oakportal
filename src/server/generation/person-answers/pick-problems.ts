import { dropDoubledStop } from "@/lib/templates/drop-doubled-stop";
import type { Party, PartyPicks, PartyRule } from "@/lib/templates/party/party-types";

// A section the template asks people about, with each chosen company's officers and shareholders.
export type PickSection = {
  section: string;
  label: string;
  rule: PartyRule;
  companies: { companyId: string; companyName: string; officers: Party[]; shareholders: Party[] }[];
};

// What still needs a choice: a contacts list with nobody picked, and an officers or shareholders list that has people but no pick.
// A single picker never blocks (its fields show as missing instead).
export function pickProblems(sections: readonly PickSection[], picks: PartyPicks): { companyId: string; tag: string; message: string }[] {
  const problems: { companyId: string; tag: string; message: string }[] = [];
  for (const section of sections) {
    if (section.rule.single) continue;
    for (const company of section.companies) {
      const chosen = picks[company.companyId]?.[section.section] ?? [];
      if (chosen.length > 0) continue;
      const hasContacts = section.rule.sources.includes("contacts");
      const hasPeople = company.officers.length + company.shareholders.length > 0;
      if (hasContacts || hasPeople) {
        problems.push({ companyId: company.companyId, tag: section.section, message: "Choose who to list under " + section.label + " for " + dropDoubledStop(company.companyName, ".") + "." });
      }
    }
  }
  return problems;
}

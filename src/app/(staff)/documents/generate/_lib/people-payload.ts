import type { Party, PartyPicks } from "@/lib/templates/party/party-types";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";

// What Generate sends: for every chosen company, the picks of every list shown (empty ones too, so a list nobody was picked for
// prints nobody). Lists from templates no longer chosen and people no longer offered are left out.
export function peoplePayload(companyIds: readonly string[], sections: readonly PersonQuestionSection[], chosen: (companyId: string, tag: string) => Party[]): PartyPicks {
  return Object.fromEntries(
    companyIds.map((companyId) => [
      companyId,
      Object.fromEntries(
        sections
          .filter((section) => section.companies.some((company) => company.companyId === companyId))
          .map((section) => [section.section, chosen(companyId, section.section).map((party) => party.key)]),
      ),
    ]),
  );
}

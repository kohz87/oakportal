import { defaultPicks } from "@/lib/templates/party/default-picks";
import type { PartyPicks } from "@/lib/templates/party/party-types";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";

// The picks after the companies' lists were read again: a list that still had everyone the record gave gets everyone it gives now, so a new
// director is in and one who left is out. A list somebody changed stays as they left it. The same object when nothing changes.
export function refreshedPicks(people: PartyPicks, before: readonly PersonQuestionSection[], now: readonly PersonQuestionSection[]): PartyPicks {
  let next = people;
  const everyone = (section: PersonQuestionSection, companyId: string) => {
    const company = section.companies.find((one) => one.companyId === companyId);
    return company ? defaultPicks(section.rule, [...new Map([...company.officers, ...company.shareholders].map((party) => [party.key, party])).values()]) : null;
  };
  for (const section of now) {
    const old = before.find((one) => one.section === section.section);
    if (!old || !section.rule.defaultAll) continue;
    for (const { companyId } of section.companies) {
      const [had, has, picked] = [everyone(old, companyId), everyone(section, companyId), people[companyId]?.[section.section]];
      if (!had || !has || !picked || JSON.stringify([...picked].sort()) !== JSON.stringify([...had].sort()) || JSON.stringify(had) === JSON.stringify(has)) continue;
      next = { ...next, [companyId]: { ...next[companyId], [section.section]: has } };
    }
  }
  return next;
}

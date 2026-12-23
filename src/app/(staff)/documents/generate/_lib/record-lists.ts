import { defaultPicks } from "@/lib/templates/party/default-picks";
import type { Party } from "@/lib/templates/party/party-types";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";

// A list of people from the record that the documents print: who is picked for it now. changed: not everyone the record gives is picked.
export type RecordList = { companyId: string; tag: string; label: string; names: string[]; changed: boolean };

// The lists that name the company's own officers or shareholders, as they are picked under People. A list of any contacts and a single person
// are choices of their own, not the record's.
export function recordLists(sections: readonly PersonQuestionSection[], chosen: (companyId: string, tag: string) => Party[]): RecordList[] {
  return sections
    .filter(({ rule }) => !rule.single && !rule.sources.includes("contacts"))
    .flatMap(({ section: tag, label, rule, companies }) =>
      companies.map(({ companyId, officers, shareholders }) => {
        const picked = chosen(companyId, tag);
        const all = defaultPicks(rule, [...officers, ...shareholders]);
        const changed = rule.defaultAll && (picked.length !== new Set(all).size || picked.some(({ key }) => !all.includes(key)));
        return { companyId, tag, label, names: picked.map(({ name }) => name), changed };
      }),
    );
}

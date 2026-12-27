import type { OakDocPersonAnswers } from "@/lib/templates/oak-doc/person-field-types";
import { documentListRule } from "./document-list-rule";
import { pickRecordKey } from "./pick-record-key";
import type { PartyRow } from "./party-types";

export type PickedLists = { people: Record<string, string[]>; personAnswers: OakDocPersonAnswers };

// The picks of a draft from before people were told apart by contact and ID number only. A key of somebody with neither stood for every post and holding of their name in the company (rows); it now names one, so each is picked by its own
// key, in the same place: all the shareholdings a list of shareholders printed, else the one record another list read. What was answered about the old key goes with each. The document prints what it did.
export function partOldPicks(rows: readonly PartyRow[], { people, personAnswers }: PickedLists): PickedLists {
  const nameOnly = rows.filter((row) => !row.contactId && !row.idNumberHash);
  const keyOf = (row: PartyRow) => (row.source === "officers" ? "officer:" : "shareholder:") + row.id;
  const nameOf = (row: PartyRow) => row.name.trim().toLowerCase();
  const parted: PickedLists = { people: {}, personAnswers: { ...personAnswers } };
  for (const [tag, picks] of Object.entries(people)) {
    const rule = documentListRule(tag);
    const answers = { ...personAnswers[tag] };
    const keys = picks.flatMap((pick) => {
      const key = pickRecordKey(pick);
      const own = nameOnly.find((row) => keyOf(row) === key);
      if (!own || !rule) return [pick];
      const fits = (row: PartyRow) => rule.sources.includes(row.source) && (row.source !== "officers" || rule.officerRoles.length === 0 || rule.officerRoles.includes(row.role));
      const all = [own, ...nameOnly.filter((row) => row !== own && nameOf(row) === nameOf(own))].filter(fits);
      const now = (rule.namespace === "shareholder" ? rows.filter((row) => all.includes(row)) : all.slice(0, 1)).map(keyOf);
      if (now.length === 0) return [pick];
      const said = answers[key];
      if (said) for (const one of now) answers[one] ??= said;
      return now.map((one) => pick.slice(0, pick.length - key.length) + one);
    });
    parted.people[tag] = [...new Set(keys)];
    if (Object.keys(answers).length > 0) parted.personAnswers[tag] = answers;
  }
  return parted;
}

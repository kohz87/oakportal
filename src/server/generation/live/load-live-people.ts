import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { toLivePerson } from "@/lib/live-doc/people/to-live-person";
import { addedPick } from "@/lib/templates/party/added-pick";
import { documentListRule } from "@/lib/templates/party/document-list-rule";
import { isNewPerson } from "@/lib/templates/party/is-new-person";
import { assertPersonRulesDecided } from "@/lib/templates/repeats/assert-person-rules-decided";
import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { toRepeatRows } from "@/lib/templates/repeats/to-repeat-rows";
import { checkPicks } from "../people/check-picks";
import { loadPickedPeople } from "../people/load-picked-people";
import { newPersonRow } from "../people/new-person-row";

// These people of the document's company as one of its lists keeps them (patterns: the repeated sections that print it; detailsNeeded: its template prints nothing for an empty detail), read from the records now, ID numbers masked. One key gives a row for
// each shareholding. Whoever is asked for here was chosen by hand for this one document, so anybody of the company or the contacts may be (addedPick), and in a list of an agreement's people somebody who is only typed. Refuses
// somebody this person may not pick; by name, somebody who is in neither; and somebody about whom a rule of the document can't be decided.
export async function loadLivePeople(ctx: Ctx, input: { companyId: string; patterns: readonly SectionNode[]; detailsNeeded: boolean; keys: readonly string[] }): Promise<LivePerson[]> {
  const pattern = input.patterns[0];
  const tag = pattern && repeatListTag(pattern.attrs);
  const rule = tag && documentListRule(tag);
  if (!rule) throw new ValidationError("This document has no such list of people. Reload the page and try again.");
  const keys = input.keys.map(addedPick);
  await checkPicks(ctx, { companyIds: [input.companyId], picks: { [input.companyId]: { [tag]: keys } } });
  const typed = input.keys.filter(isNewPerson);
  const rows = [...toRepeatRows(await loadPickedPeople(ctx, { companyId: input.companyId, keys: input.keys.filter((key) => !isNewPerson(key)).map(addedPick), rule })), ...typed.map((key) => newPersonRow(rule.namespace, key))];
  if (input.detailsNeeded) assertPersonRulesDecided(input.patterns.map(({ attrs }) => attrs), () => rows);
  return rows.map((person) => toLivePerson(person));
}

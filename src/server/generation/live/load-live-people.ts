import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { toLivePerson } from "@/lib/live-doc/people/to-live-person";
import { partyRule } from "@/lib/templates/party/party-rule";
import { assertPersonRulesDecided } from "@/lib/templates/repeats/assert-person-rules-decided";
import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { toRepeatRows } from "@/lib/templates/repeats/to-repeat-rows";
import { checkPicks } from "../people/check-picks";
import { loadPickedPeople } from "../people/load-picked-people";

// These people of the document's company as one of its lists keeps them (patterns: the repeated sections that print it; detailsNeeded: its template prints nothing for an empty detail), read from the records now, ID numbers masked. One key gives a row for
// each shareholding. Refuses people the list may not name, or whom this person may not pick, by the rules of the Generate documents page; by
// name, somebody the company no longer lists; and somebody about whom a rule of the document can't be decided.
export async function loadLivePeople(ctx: Ctx, input: { companyId: string; patterns: readonly SectionNode[]; detailsNeeded: boolean; keys: readonly string[] }): Promise<LivePerson[]> {
  const pattern = input.patterns[0];
  const tag = pattern && repeatListTag(pattern.attrs);
  const rule = tag && partyRule(tag);
  if (!rule) throw new ValidationError("This document has no such list of people. Reload the page and try again.");
  await checkPicks(ctx, { companyIds: [input.companyId], picks: { [input.companyId]: { [tag]: [...input.keys] } } });
  const rows = toRepeatRows(await loadPickedPeople(ctx, { companyId: input.companyId, keys: input.keys, rule }));
  if (input.detailsNeeded) assertPersonRulesDecided(input.patterns.map(({ attrs }) => attrs), () => rows);
  return rows.map((person) => toLivePerson(person));
}

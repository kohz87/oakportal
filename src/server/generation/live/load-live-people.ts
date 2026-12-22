import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import type { LivePerson, LiveState } from "@/lib/live-doc/live-state-schema";
import { repeatedSections } from "@/lib/live-doc/people/repeated-sections";
import { toLivePerson } from "@/lib/live-doc/people/to-live-person";
import { partyRule } from "@/lib/templates/party/party-rule";
import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import { toRepeatRows } from "@/lib/templates/repeats/to-repeat-rows";
import { loadPickedPeople } from "../people/load-picked-people";

// These people of the document's company as one of its lists keeps them, read from the records now, ID numbers masked. One key gives a row for
// each shareholding. Throws by name for somebody the company no longer lists, and for a list that is not one of people.
export async function loadLivePeople(ctx: Ctx, input: { companyId: string; state: LiveState; list: string; keys: readonly string[] }): Promise<LivePerson[]> {
  const pattern = repeatedSections(input.state, input.list)[0];
  const rule = pattern && partyRule(repeatListTag(pattern.attrs) ?? "");
  if (!rule) throw new ValidationError("This document has no such list of people. Reload the page and try again.");
  return toRepeatRows(await loadPickedPeople(ctx, { companyId: input.companyId, keys: input.keys, rule })).map((person) => toLivePerson(person));
}

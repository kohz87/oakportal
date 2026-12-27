import type { Ctx } from "@/lib/ctx/types";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { readFrom } from "@/lib/live-doc/people/read-from";
import { groupPartyRows } from "@/lib/templates/party/group-party-rows";
import { partyRecordKeys } from "@/lib/templates/party/party-record-keys";
import type { PartyRule } from "@/lib/templates/party/party-types";
import { loadPartyRows } from "../people/load-party-rows";
import { defaultPeople } from "../repeats/default-people";

// The keys of the people a list that prints everybody would print today and that a document does not know: neither in it nor taken out of it, by
// whichever key they had when they were read. Nobody for a list of chosen people: who is missing there was a person's choice.
export async function listNewPeople(ctx: Ctx, input: { companyId: string; rule: PartyRule; known: readonly LivePerson[] }): Promise<string[]> {
  if (!input.rule.defaultAll) return [];
  const known = new Set(input.known.map((one) => personRecordKey(one.key)));
  // Whoever stands by themselves now may be in the document under the key of another of their name.
  const from = new Set(input.known.map((one) => readFrom(one)));
  const groups = new Map(groupPartyRows((await loadPartyRows(ctx, input.companyId)).rows).map((group) => [group.key, group.rows]));
  return (await defaultPeople(ctx, input.companyId, input.rule)).filter((key) => !from.has(key) && ![key, ...partyRecordKeys(groups.get(key) ?? [])].some((one) => known.has(one)));
}

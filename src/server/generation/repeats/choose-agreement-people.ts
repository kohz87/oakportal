import type { Ctx } from "@/lib/ctx/types";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { documentListRule } from "@/lib/templates/party/document-list-rule";
import { isNewPerson } from "@/lib/templates/party/is-new-person";
import { pickRecordKey } from "@/lib/templates/party/pick-record-key";
import { toRepeatRows, type RepeatPerson } from "@/lib/templates/repeats/to-repeat-rows";
import { loadPersonOf } from "../people/load-person-of";
import { newPersonRow } from "../people/new-person-row";
import { loadPickedPeople } from "../people/load-picked-people";
import { readPickedPeople } from "../people/read-picked-people";

// The signers or representatives one document chose for itself (keys), in its order. Whoever the agreement names (listed) reads as it says; anybody else as the records have them now. Somebody who is gone throws, or with skipGone is left out.
export async function chooseAgreementPeople(ctx: Ctx, input: { companyId: string; tag: string; keys: readonly string[]; listed: readonly RepeatPerson[]; since: Date; skipGone: boolean }): Promise<RepeatPerson[]> {
  const { companyId, listed, since } = input;
  const rule = documentListRule(input.tag)!;
  // One person picked by their post and as a contact is listed once, where they stand first.
  const personOf = await loadPersonOf(ctx, companyId);
  const picked = input.keys.map(pickRecordKey);
  const keys = picked.filter((key, i) => picked.findIndex((other) => personOf(other) === personOf(key)) === i);
  const known = new Map(listed.map((person) => [person.key, person]));
  const others = input.keys.filter((pick) => !known.has(pickRecordKey(pick)) && !isNewPerson(pickRecordKey(pick)));
  const pick = { companyId, keys: others, rule, since };
  const read = toRepeatRows(input.skipGone ? (await readPickedPeople(ctx, pick)).items : await loadPickedPeople(ctx, pick));
  return keys.flatMap((key) => (isNewPerson(key) ? newPersonRow(rule.namespace, key) : (known.get(key) ?? read.filter((person) => personRecordKey(person.key) === key))));
}

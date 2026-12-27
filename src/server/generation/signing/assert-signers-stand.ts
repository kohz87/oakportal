import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { joinNames } from "@/lib/labels/join-names";
import { liveSignPlaces } from "@/lib/live-doc/live-sign-places";
import { isFromCompany } from "@/lib/live-doc/people/is-from-company";
import { ownsAgreementList } from "@/lib/live-doc/people/owns-agreement-list";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { groupPartyRows } from "@/lib/templates/party/group-party-rows";
import { partyRecordKeys } from "@/lib/templates/party/party-record-keys";
import { whoSigns } from "@/lib/templates/signatures/who-signs";
import { readStoredLive } from "../live/read-stored-live";
import { loadPartyRows } from "../people/load-party-rows";
import { itemPeople } from "../person-answers/item-people";

// Refuses to send a letter whose own signers (or representatives who sign too) are not all still the company's: whoever was chosen for their post there and has left is named. Somebody taken from the contacts, or typed, is in it
// on purpose as a person of their own. A letter that follows its agreement is checked there (resolve-representatives.ts).
export async function assertSignersStand(ctx: Ctx, letter: { id: string; title: string; status: string; companyId: string | null; contentJson: unknown; liveState: unknown }): Promise<void> {
  const live = letter.companyId === null ? null : readStoredLive(letter);
  if (!live) return;
  const item = await getScopedDb(ctx).documentGenerationBatchItem.findFirst({ where: { generatedDocumentId: letter.id }, orderBy: { createdAt: "desc" }, select: { configuration: true } });
  const picks = itemPeople(item?.configuration);
  const own = Object.entries(live.state.people).flatMap(([list, people]) => (ownsAgreementList(live.state, list, picks) ? people.map((person) => ({ list, person })) : []));
  if (own.length === 0) return;
  const signs = whoSigns(liveSignPlaces(live));
  // Without a place to sign in the text, its list of signers says who does.
  const signers = own.filter(({ list, person }) => !person.other && (signs.size === 0 ? list === "repeat.signers" : signs.has(personRecordKey(person.key))));
  const { rows } = await loadPartyRows(ctx, letter.companyId!);
  const here = new Set(groupPartyRows(rows).flatMap((group) => [group.key, ...partyRecordKeys(group.rows)]));
  const gone = signers.filter(({ person }) => (/^(officer|shareholder):/.test(person.key) || isFromCompany(person)) && !here.has(personRecordKey(person.key)));
  if (gone.length === 0) return;
  const names = [...new Set(gone.map(({ person }) => person.fields.name?.value || "Somebody"))];
  throw new ConflictError(
    joinNames(names) + (names.length === 1 ? " is" : " are") + " no longer on the company’s record, so " + letter.title + " is not sent for signing. " + (letter.status === "FINALIZED" ? "Unlock it" : "Open it") + " and take them out of its people. If they should still sign, add them again from the contacts.",
  );
}

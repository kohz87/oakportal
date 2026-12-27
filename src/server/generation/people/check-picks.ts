import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { personSectionLabel } from "@/lib/templates/oak-doc/person-section-label";
import { SINGLE_PICKER_LABELS } from "@/lib/templates/party/single-picker-labels";
import { mergeParties } from "@/lib/templates/party/merge-parties";
import { pickRecordKey } from "@/lib/templates/party/pick-record-key";
import { documentListRule } from "@/lib/templates/party/document-list-rule";
import { groupPartyRows } from "@/lib/templates/party/group-party-rows";
import { isNewPerson } from "@/lib/templates/party/is-new-person";
import { partyRecordKeys } from "@/lib/templates/party/party-record-keys";
import { isAgreementRepeat } from "@/lib/templates/agreement/is-agreement-repeat";
import { listRepeat } from "@/lib/live-doc/people/list-repeat";
import type { Party, PartyPicks } from "@/lib/templates/party/party-types";
import { loadPartyRows } from "./load-party-rows";
import { stalePickError } from "./stale-pick-error";

// Refuses picks the server cannot stand behind: every company is in the batch, every tag names a rule, a single picker holds one person,
// and each person is listed for that company (in a source the rule allows, with an allowed role). A contact the company does not list
// needs contacts:read. A pick somebody added by hand (addedPick) may be anybody of the company or the contacts, whatever posts the list is for, but for a list of
// one; in a list of an agreement's people also somebody no record knows (isNewPerson). Throws ValidationError or PermissionError; returns nothing.
export async function checkPicks(ctx: Ctx, input: { picks: PartyPicks; companyIds: string[] }): Promise<void> {
  const batch = new Set(input.companyIds);
  for (const [companyId, tags] of Object.entries(input.picks)) {
    if (!batch.has(companyId)) throw new ValidationError("A chosen company is not in this batch.");
    let listed: { parties: Party[]; personOf: Map<string, string> } | null = null;
    for (const [tag, keys] of Object.entries(tags)) {
      const rule = documentListRule(tag);
      if (!rule) throw new ValidationError("A chosen people list is not one the template asks for.");
      if (rule.single && keys.length > 1) throw new ValidationError("Choose one person only for " + (SINGLE_PICKER_LABELS[tag] ?? personSectionLabel(tag)) + ".");
      if (keys.length === 0) continue;
      // Each key is checked against the company's own list first; a key that list does not hold is a contact, which must be live and allowed.
      if (!listed) {
        const { rows } = await loadPartyRows(ctx, companyId);
        // An agreement names people by their post, whoever they are linked to.
        // Somebody's own post or holding stays a pick of its own where the lists show it under the contact it belongs to (whoseRows).
        listed = { parties: [...mergeParties(rows), ...mergeParties(rows.map((row) => ({ ...row, person: row.self })))], personOf: new Map(groupPartyRows(rows).flatMap((group) => partyRecordKeys(group.rows).map((record) => [record, group.key] as const))) };
      }
      const { parties, personOf } = listed;
      const allowedHere = (party: Party): boolean => {
        if (!party.sources.some((source) => rule.sources.includes(source))) return false;
        return rule.officerRoles.length === 0 || party.roles.some((role) => rule.officerRoles.includes(role));
      };
      for (const pick of keys) {
        const key = pickRecordKey(pick);
        const anybody = key !== pick && !rule.single;
        if (anybody && isNewPerson(key) && isAgreementRepeat(listRepeat(tag))) continue;
        const party = parties.find((item) => item.key === key || (anybody && item.key === personOf.get(key)));
        if (party) {
          if (!anybody && !allowedHere(party)) throw await stalePickError(ctx, { companyId, key });
          continue;
        }
        if (!key.startsWith("contact:") || !(anybody || rule.sources.includes("contacts"))) throw await stalePickError(ctx, { companyId, key });
        await requirePermission(ctx, "contacts", "read");
        const live = await getScopedDb(ctx).contact.findFirst({ where: { id: key.slice("contact:".length), deletedAt: null }, select: { id: true } });
        if (!live) throw await stalePickError(ctx, { companyId, key });
      }
    }
  }
}

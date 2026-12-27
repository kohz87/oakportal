import type { Ctx } from "@/lib/ctx/types";
import { groupPartyRows } from "@/lib/templates/party/group-party-rows";
import { partyRecordKeys } from "@/lib/templates/party/party-record-keys";
import { loadPartyRows } from "./load-party-rows";

// Whose record a key is in one company: every post, holding and contact of one person answers with the same key. A key the company does not know answers with itself.
export async function loadPersonOf(ctx: Ctx, companyId: string): Promise<(key: string) => string> {
  const { rows } = await loadPartyRows(ctx, companyId);
  const owner = new Map(groupPartyRows(rows).flatMap((group) => partyRecordKeys(group.rows).map((key) => [key, group.key] as const)));
  return (key) => owner.get(key) ?? key;
}

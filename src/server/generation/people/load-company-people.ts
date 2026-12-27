import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { formatOfficerRole } from "@/lib/templates/format-officer-role";
import { groupPartyRows } from "@/lib/templates/party/group-party-rows";
import { mergeParties } from "@/lib/templates/party/merge-parties";
import { offeredTo } from "@/lib/templates/party/offered-to";
import { partyRecordKeys } from "@/lib/templates/party/party-record-keys";
import type { Party } from "@/lib/templates/party/party-types";
import { loadPartyRows } from "./load-party-rows";

// Everybody on the company's record, once each with their posts in words: whom "Add person" offers first, whatever posts a list is for. Null for a document without a
// company, and for somebody who may not read companies: then nobody can be told to have left it.
export async function loadCompanyPeople(ctx: Ctx, companyId: string | null): Promise<Party[] | null> {
  if (!companyId || !(await hasPermission(ctx, "companies", "read"))) return null;
  try {
    const { rows } = await loadPartyRows(ctx, companyId);
    const records = new Map(groupPartyRows(rows).map((group) => [group.key, partyRecordKeys(group.rows)]));
    const parties = mergeParties(rows);
    const from = (source: "officers" | "shareholders") => parties.filter((party) => party.sources.includes(source));
    return offeredTo({ officers: from("officers"), shareholders: from("shareholders") }).map((party) => ({ ...party, roles: [...party.roles, ...(party.sources.includes("shareholders") ? ["SHAREHOLDER"] : [])].map(formatOfficerRole), records: records.get(party.key)! }));
  } catch (err) {
    if (err instanceof NotFoundError) return null;
    throw err;
  }
}

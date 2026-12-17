import type { Ctx } from "@/lib/ctx/types";
import { mergeParties } from "@/lib/templates/party/merge-parties";
import type { Party } from "@/lib/templates/party/party-types";
import { loadPartyRows } from "./load-party-rows";

// The people a company's wizard lists: its current officers and shareholders, merged so one person has one key across both lists.
// Safe to send to the browser: no ID number or hash leaves this function. Roles are the stored codes; the caller puts them into words.
export async function loadCompanyParties(ctx: Ctx, companyId: string): Promise<{ companyName: string; officers: Party[]; shareholders: Party[] }> {
  const { companyName, rows } = await loadPartyRows(ctx, companyId);
  const parties = mergeParties(rows);
  return {
    companyName,
    officers: parties.filter((party) => party.sources.includes("officers")),
    shareholders: parties.filter((party) => party.sources.includes("shareholders")),
  };
}

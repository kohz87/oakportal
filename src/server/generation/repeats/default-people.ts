import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { defaultPicks } from "@/lib/templates/party/default-picks";
import { mergeParties } from "@/lib/templates/party/merge-parties";
import type { PartyRule } from "@/lib/templates/party/party-types";
import { loadPartyRows } from "../people/load-party-rows";

// Whom a list prints when nobody chose (an agent or an automation made the document): every current director or shareholder, and for a list of
// contacts all of the company's contacts, as in a Word template.
export async function defaultPeople(ctx: Ctx, companyId: string, rule: PartyRule): Promise<string[]> {
  if (!rule.defaultAll) {
    const db = getScopedDb(ctx);
    const links = await db.companyContact.findMany({ where: { companyId, deletedAt: null }, orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }], select: { contactId: true } });
    const live = await db.contact.findMany({ where: { id: { in: links.map((link) => link.contactId) }, deletedAt: null }, select: { id: true } });
    const ids = new Set(live.map((contact) => contact.id));
    return [...new Set(links.map((link) => link.contactId))].filter((id) => ids.has(id)).map((id) => "contact:" + id);
  }
  const parties = mergeParties((await loadPartyRows(ctx, companyId)).rows);
  const listed = parties.filter((party) => party.sources.some((source) => rule.sources.includes(source)) && (rule.officerRoles.length === 0 || party.roles.some((role) => rule.officerRoles.includes(role))));
  return defaultPicks(rule, listed);
}

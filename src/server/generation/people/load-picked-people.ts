import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { buildOakDocItems } from "@/lib/templates/oak-doc/build-oak-doc-items";
import { personItem } from "@/lib/templates/oak-doc/person-item";
import type { OakDocItem } from "@/lib/templates/oak-doc/oak-doc-types";
import { groupPartyRows } from "@/lib/templates/party/group-party-rows";
import type { PartyRule } from "@/lib/templates/party/party-types";
import { loadContactDetails } from "@/server/generation/load-contact-details";
import { contactPerson } from "@/server/generation/contact-person";
import { officerPerson } from "@/server/generation/officer-person";
import { OFFICER_SELECT } from "@/server/generation/officer-select";
import { loadCompanySnapshot } from "@/server/templates/load-company-snapshot";
import { loadPartyRows } from "./load-party-rows";
import { findFormerPerson } from "../sources/find-former-person";
import { shareholderPerson } from "./shareholder-person";
import { stalePickError } from "./stale-pick-error";

const HOLDER_SELECT = { id: true, contactId: true, name: true, shareholderType: true, identificationType: true, idNumberPrefix: true, idNumberLast4: true, nationality: true, address: true, allotmentDate: true } as const;
const CONTACT_SELECT = { id: true, contactType: true, fullName: true, identificationType: true, idNumberPrefix: true, idNumberLast4: true, nationality: true, fullAddress: true, corporateUen: true } as const;

// The picked people as items, in pick order, each with the key they were picked by. Directors and shareholders print exactly as their
// sections always have (one item per holding for a shareholder); the other lists print the officer, shareholder or contact record.
// A key the company no longer lists throws, by name (never silently dropped). since is when they were picked: in a list that takes any contact,
// somebody who was an officer or shareholder then and has left is refused too, though they are still a contact.
export async function loadPickedPeople(ctx: Ctx, input: { companyId: string; keys: readonly string[]; rule: PartyRule; since?: Date }): Promise<OakDocItem[]> {
  if (input.keys.length === 0) return [];
  const db = getScopedDb(ctx);
  const ns = input.rule.namespace;
  const { rows } = await loadPartyRows(ctx, input.companyId);
  const groups = new Map(groupPartyRows(rows).map((group) => [group.key, group.rows]));
  const sectionItems = ns === "director" || ns === "shareholder" ? buildOakDocItems((await loadCompanySnapshot(ctx, input.companyId)).company)["repeat." + ns + "s"] ?? [] : [];
  const [officers, holders] = await Promise.all([
    db.companyOfficer.findMany({ where: { companyId: input.companyId, isCurrent: true }, select: OFFICER_SELECT }),
    db.companyShareholder.findMany({ where: { companyId: input.companyId, isCurrent: true }, select: HOLDER_SELECT }),
  ]);
  const pickedContactIds = input.keys.flatMap((key) => (key.startsWith("contact:") ? [key.slice("contact:".length)] : []));
  const contactIds = [...officers, ...holders].flatMap((row) => (row.contactId ? [row.contactId] : [])).concat(pickedContactIds);
  const details = await loadContactDetails(ctx, contactIds);
  const companies = contactIds.length
    ? await db.contact.findMany({ where: { id: { in: contactIds }, contactType: "CORPORATE" }, select: { id: true, corporateUen: true } })
    : [];
  const corporate = new Map(companies.map((contact) => [contact.id, contact]));
  const items: OakDocItem[] = [];
  for (const key of input.keys) {
    const group = groups.get(key) ?? [];
    if (ns === "director" || ns === "shareholder") {
      const records = new Set(group.map((row) => (row.source === "officers" ? "officer:" : "shareholder:") + row.id));
      const found = sectionItems.filter((item) => item.recordKey !== undefined && records.has(item.recordKey));
      if (found.length === 0) throw await stalePickError(ctx, { companyId: input.companyId, key });
      // A person holding two director posts is listed once; each shareholding is its own line.
      // Whether a director is a company is on the linked contact, not on the officer's record.
      const isCorporate: Record<string, string> = ns === "director" ? { "director.isCorporate": group.some((row) => row.corporate) ? "Yes" : "" } : {};
      for (const item of ns === "director" ? found.slice(0, 1) : found) items.push({ ...item, values: { ...item.values, ...isCorporate }, key });
      continue;
    }
    const officer = group
      .filter((row) => row.source === "officers" && (input.rule.officerRoles.length === 0 || input.rule.officerRoles.includes(row.role)))
      .map((row) => officers.find((record) => record.id === row.id))
      .find((record) => record !== undefined);
    const holder = holders.find((record) => group.some((row) => row.source === "shareholders" && row.id === record.id));
    if (officer && input.rule.sources.includes("officers")) {
      items.push({ ...personItem(ns, officerPerson(officer, details)), key });
      continue;
    }
    if (holder && input.rule.sources.includes("shareholders")) {
      items.push({ ...personItem(ns, shareholderPerson(holder, details, corporate.get(holder.contactId ?? ""))), key });
      continue;
    }
    if (!key.startsWith("contact:") || !input.rule.sources.includes("contacts")) throw await stalePickError(ctx, { companyId: input.companyId, key });
    const id = key.slice("contact:".length);
    const contact = await db.contact.findFirst({ where: { id, deletedAt: null }, select: CONTACT_SELECT });
    if (!contact) throw await stalePickError(ctx, { companyId: input.companyId, key });
    if (input.since && (await findFormerPerson(ctx, { companyId: input.companyId, key, since: input.since })).left) throw await stalePickError(ctx, { companyId: input.companyId, key });
    const link = await db.companyContact.findFirst({ where: { companyId: input.companyId, contactId: id, deletedAt: null }, select: { relationship: true } });
    items.push({ ...personItem(ns, contactPerson({ relationship: link?.relationship ?? "", contact }, details)), key, fromContacts: true });
  }
  return items;
}

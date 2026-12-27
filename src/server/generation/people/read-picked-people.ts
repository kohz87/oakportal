import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { buildOakDocItems } from "@/lib/templates/oak-doc/build-oak-doc-items";
import { personItem } from "@/lib/templates/oak-doc/person-item";
import type { OakDocItem } from "@/lib/templates/oak-doc/oak-doc-types";
import { groupPartyRows } from "@/lib/templates/party/group-party-rows";
import { partyRecordKeys } from "@/lib/templates/party/party-record-keys";
import { pickRecordKey } from "@/lib/templates/party/pick-record-key";
import type { PartyRow, PartyRule } from "@/lib/templates/party/party-types";
import { inOfficeWhere } from "@/server/companies/in-office-where";
import { loadContactDetails } from "@/server/generation/load-contact-details";
import { contactPerson } from "@/server/generation/contact-person";
import { officerPerson } from "@/server/generation/officer-person";
import { OFFICER_SELECT } from "@/server/generation/officer-select";
import { loadCompanySnapshot } from "@/server/templates/load-company-snapshot";
import { loadPartyRows } from "./load-party-rows";
import { findFormerPerson } from "../sources/find-former-person";
import { shareholderPerson } from "./shareholder-person";

const HOLDER_SELECT = { id: true, contactId: true, name: true, shareholderType: true, identificationType: true, idNumberPrefix: true, idNumberLast4: true, nationality: true, address: true, allotmentDate: true } as const;
const CONTACT_SELECT = { id: true, contactType: true, fullName: true, identificationType: true, idNumberPrefix: true, idNumberLast4: true, nationality: true, fullAddress: true, corporateUen: true } as const;

// The picked people as items, in pick order, each with the key they were picked by. Directors and shareholders print exactly as their
// sections always have (one item per holding for a shareholder); the other lists print the officer, shareholder or contact record.
// gone holds each key the company no longer lists: the caller says so or takes them out, and never drops them silently. since is when they were
// picked: in a list that takes any contact, somebody who was an officer or shareholder then and has left is gone too, though they are still a
// contact. Somebody added by hand (addedPick) is read in the way of the list where it knows them, else by whatever the company or the contacts hold about them.
// Each key prints its own record: shares that are a contact's by their ID number (whoseRows) print under the contact's key only where the contact has nothing of its own to print.
// The company is read once, however many people are asked for.
export async function readPickedPeople(ctx: Ctx, input: { companyId: string; keys: readonly string[]; rule: PartyRule; since?: Date }): Promise<{ items: OakDocItem[]; gone: string[] }> {
  if (input.keys.length === 0) return { items: [], gone: [] };
  const db = getScopedDb(ctx);
  const ns = input.rule.namespace;
  const { rows } = await loadPartyRows(ctx, input.companyId);
  // Somebody picked by their post is still that person once the post is linked to a contact, though their key is the contact's from then on.
  const ownRows = new Map(groupPartyRows(rows.map((row) => ({ ...row, person: row.self }))).flatMap((group) => [...partyRecordKeys(group.rows), group.key].map((key) => [key, group.rows] as const)));
  const joinedRows = new Map(groupPartyRows(rows).map((group) => [group.key, group.rows]));
  const sectionItems = ns === "director" || ns === "shareholder" ? buildOakDocItems((await loadCompanySnapshot(ctx, input.companyId)).company)["repeat." + ns + "s"] ?? [] : [];
  const [officers, holders] = await Promise.all([
    db.companyOfficer.findMany({ where: { companyId: input.companyId, ...inOfficeWhere() }, select: OFFICER_SELECT }),
    db.companyShareholder.findMany({ where: { companyId: input.companyId, isCurrent: true }, select: HOLDER_SELECT }),
  ]);
  const pickedContactIds = input.keys.map(pickRecordKey).flatMap((key) => (key.startsWith("contact:") ? [key.slice("contact:".length)] : []));
  const contactIds = [...officers, ...holders].flatMap((row) => (row.contactId ? [row.contactId] : [])).concat(pickedContactIds);
  const details = await loadContactDetails(ctx, contactIds);
  const companies = contactIds.length
    ? await db.contact.findMany({ where: { id: { in: contactIds }, contactType: "CORPORATE" }, select: { id: true, corporateUen: true } })
    : [];
  const corporate = new Map(companies.map((contact) => [contact.id, contact]));
  const items: OakDocItem[] = [];
  const gone: string[] = [];
  const read = (group: PartyRow[], key: string, anybody: boolean): OakDocItem[] => {
    if (ns === "director" || ns === "shareholder") {
      const records = new Set(partyRecordKeys(group));
      const found = sectionItems.filter((item) => item.recordKey !== undefined && records.has(item.recordKey));
      // A person holding two director posts is listed once; each shareholding is its own line.
      // Whether a director is a company is on the linked contact, not on the officer's record.
      const isCorporate: Record<string, string> = ns === "director" ? { "director.isCorporate": group.some((row) => row.corporate) ? "Yes" : "" } : {};
      if (found.length > 0 || !anybody) return (ns === "director" ? found.slice(0, 1) : found).map((item) => ({ ...item, values: { ...item.values, ...isCorporate }, key }));
    }
    const posts = group.filter((row) => row.source === "officers");
    const fits = posts.filter((row) => input.rule.officerRoles.length === 0 || input.rule.officerRoles.includes(row.role));
    const officer = (fits.length === 0 && anybody ? posts : fits)
      .map((row) => officers.find((record) => record.id === row.id))
      .find((record) => record !== undefined);
    if (officer && (anybody || input.rule.sources.includes("officers"))) return [{ ...personItem(ns, officerPerson(officer, details)), key }];
    const holder = holders.find((record) => group.some((row) => row.source === "shareholders" && row.id === record.id));
    if (holder && (anybody || input.rule.sources.includes("shareholders"))) return [{ ...personItem(ns, shareholderPerson(holder, details, corporate.get(holder.contactId ?? ""))), key }];
    return [];
  };
  for (const pick of input.keys) {
    const key = pickRecordKey(pick);
    const anybody = key !== pick && !input.rule.single;
    const own = read(ownRows.get(key) ?? [], key, anybody);
    if (own.length > 0) {
      items.push(...own);
      continue;
    }
    const joined = read(joinedRows.get(key) ?? [], key, anybody);
    const isSection = ns === "director" || ns === "shareholder";
    const id = key.startsWith("contact:") && (anybody || (!isSection && input.rule.sources.includes("contacts"))) ? key.slice("contact:".length) : null;
    const contact = id === null ? null : await db.contact.findFirst({ where: { id, deletedAt: null }, select: CONTACT_SELECT });
    if (id === null || !contact || (input.since && (await findFormerPerson(ctx, { companyId: input.companyId, key, since: input.since })).left)) {
      if (joined.length > 0) items.push(...joined);
      else gone.push(pick);
      continue;
    }
    const link = await db.companyContact.findFirst({ where: { companyId: input.companyId, contactId: id, deletedAt: null }, select: { relationship: true } });
    items.push({ ...personItem(ns, contactPerson({ relationship: link?.relationship ?? "", contact }, details)), key, fromContacts: true });
  }
  return { items, gone };
}

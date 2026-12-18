import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { GENERAL_DETAIL_WHERE } from "@/lib/contacts/main-contact-detail";

// Every email address on file for the workspace's live companies, lower case, mapped to the companies that hold it: a company's own email
// addresses, and the email addresses of its live, active contacts through live links. The shared mailbox's address is left out, so it never
// matches. Built once per run.
export async function loadAddressBook(ctx: Ctx, mailbox: string): Promise<Map<string, string[]>> {
  const scoped = getScopedDb(ctx);
  const [companyDetails, contactDetails, links] = await Promise.all([
    scoped.contactDetail.findMany({
      // A contact's detail tied to the company counts only while that contact is live and active.
      where: { detailType: "EMAIL", deletedAt: null, companyId: { not: null }, company: { deletedAt: null }, OR: [{ contactId: null }, { contact: { deletedAt: null, isActive: true } }] },
      select: { companyId: true, value: true },
    }),
    scoped.contactDetail.findMany({
      where: { ...GENERAL_DETAIL_WHERE, detailType: "EMAIL", deletedAt: null, contactId: { not: null }, contact: { deletedAt: null, isActive: true } },
      select: { contactId: true, value: true },
    }),
    scoped.companyContact.findMany({ where: { deletedAt: null, company: { deletedAt: null } }, select: { companyId: true, contactId: true } }),
  ]);
  const companiesOfContact = new Map<string, string[]>();
  for (const link of links) companiesOfContact.set(link.contactId, [...(companiesOfContact.get(link.contactId) ?? []), link.companyId]);
  const book = new Map<string, Set<string>>();
  const add = (value: string, companyIds: readonly string[]) => {
    const address = value.trim().toLowerCase();
    if (address === "" || address === mailbox.toLowerCase()) return;
    const held = book.get(address) ?? new Set<string>();
    for (const id of companyIds) held.add(id);
    book.set(address, held);
  };
  for (const detail of companyDetails) if (detail.companyId) add(detail.value, [detail.companyId]);
  for (const detail of contactDetails) if (detail.contactId) add(detail.value, companiesOfContact.get(detail.contactId) ?? []);
  return new Map([...book].map(([address, ids]) => [address, [...ids]]));
}

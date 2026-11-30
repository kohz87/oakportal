import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";

export interface ClientEmailRecipient {
  contactId: string;
  name: string;
  email: string;
}

export interface ClientEmailTarget {
  companyName: string;
  recipients: ClientEmailRecipient[];
}

// Finds the address each chosen contact is mailed at. Every check runs here on the server: the company is live, the link to it
// is live, the contact is live and active, and an email on file is valid. The caller supplies only ids, so an agent cannot name
// an address that is not on file. The check is all or nothing: every failing id is named and nothing is sent. Two contacts
// sharing one address get one email.
export async function resolveClientEmailRecipients(ctx: Ctx, companyId: string, contactIds: readonly string[]): Promise<ClientEmailTarget> {
  const scoped = getScopedDb(ctx);
  const company = await scoped.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { name: true } });
  if (!company) throw new NotFoundError("Company not found.");
  const ids = [...contactIds];
  const [links, contacts, details] = await Promise.all([
    scoped.companyContact.findMany({ where: { companyId, contactId: { in: ids }, deletedAt: null }, select: { contactId: true } }),
    scoped.contact.findMany({ where: { id: { in: ids }, deletedAt: null, isActive: true }, select: { id: true, fullName: true } }),
    // Primary first, then display order: the same address the request and the reminder use for a contact.
    scoped.contactDetail.findMany({
      where: { contactId: { in: ids }, detailType: "EMAIL", deletedAt: null },
      select: { contactId: true, value: true },
      orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }],
    }),
  ]);
  const linked = new Set(links.map((link) => link.contactId));
  const names = new Map(contacts.map((contact) => [contact.id, contact.fullName]));
  const emailOf = new Map<string, string>();
  for (const detail of details) {
    if (!detail.contactId || emailOf.has(detail.contactId)) continue;
    const email = z.email().safeParse(detail.value.trim());
    if (email.success) emailOf.set(detail.contactId, email.data);
  }
  const failing = ids.filter((id) => !linked.has(id) || !names.has(id) || !emailOf.has(id));
  if (failing.length > 0) {
    throw new ValidationError("Each recipient must be a contact linked to this company with an email address on file.", {
      contactIds: failing.map((id) => "Contact " + id + " is not a live contact linked to this company with an email on file."),
    });
  }
  const seen = new Set<string>();
  const recipients: ClientEmailRecipient[] = [];
  for (const id of ids) {
    const email = emailOf.get(id) ?? "";
    if (seen.has(email.toLowerCase())) continue;
    seen.add(email.toLowerCase());
    recipients.push({ contactId: id, name: names.get(id) ?? "", email });
  }
  return { companyName: company.name, recipients };
}

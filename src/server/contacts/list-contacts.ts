import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { maskIdNumber } from "@/lib/crypto/id-number/mask-id-number";
import { getScopedDb } from "@/lib/db/scoped";
import { pickPrimaryDetails } from "@/server/companies/pick-primary-details";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { hashIdNumber } from "@/lib/crypto/id-number/hash-id-number";
import { normalizeIdNumber } from "@/lib/crypto/id-number/normalize-id-number";
import { loadContactCompanyLinks } from "./load-contact-company-links";
import { listContactsSchema } from "./schemas";
import { escapeLike } from "@/lib/db/escape-like";

// Lists live contacts. Search matches full name, corporate name, email or phone. Only when the caller sets options.matchIdNumber (default false; the Contacts page does, the palette never) does it also match an exact ID number (on the keyed hash, never decrypted; never for agents, so an agent cannot confirm whether a number belongs to a client).
// Each row carries the nationality and the active company links (id, name); names need companies:read.
// The mask comes from the stored prefix and last four characters; nothing is decrypted and no plain number is returned.
export async function listContacts(ctx: Ctx, input: unknown, options: { matchIdNumber?: boolean } = {}) {
  await requirePermission(ctx, "contacts", "read");
  const { search, contactType, limit = 50 } = parseOrThrow(listContactsSchema, input);
  const db = getScopedDb(ctx);
  const where: Prisma.ContactWhereInput = { deletedAt: null };
  if (contactType) where.contactType = contactType;
  if (search) {
    const detailHits = await db.contactDetail.findMany({
      where: { deletedAt: null, detailType: { in: ["EMAIL", "PHONE"] }, value: { contains: escapeLike(search), mode: "insensitive" } },
      select: { contactId: true },
    });
    const contactIds = detailHits.flatMap((d) => (d.contactId ? [d.contactId] : []));
    const normalizedId = normalizeIdNumber(search);
    const idHash = options.matchIdNumber === true && ctx.actor !== "agent" && normalizedId.length >= 5 && /\d/.test(normalizedId) ? hashIdNumber(normalizedId) : null;
    where.OR = [
      ...(idHash ? [{ idNumberHash: idHash }] : []),
      { fullName: { contains: escapeLike(search), mode: "insensitive" } },
      { corporateName: { contains: escapeLike(search), mode: "insensitive" } },
      { id: { in: contactIds } },
    ];
  }
  const rows = await db.contact.findMany({ where, orderBy: [{ fullName: "asc" }, { id: "asc" }], take: limit });
  const links = await loadContactCompanyLinks(ctx, rows.map((row) => row.id));
  const details = await db.contactDetail.findMany({
    where: { deletedAt: null, contactId: { in: rows.map((row) => row.id) }, detailType: { in: ["EMAIL", "PHONE"] } },
    orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }, { id: "asc" }],
    select: { contactId: true, detailType: true, value: true },
  });
  const primary = pickPrimaryDetails(details);
  return rows.map((row) => ({
    id: row.id,
    contactType: row.contactType,
    fullName: row.fullName,
    corporateName: row.corporateName,
    identificationType: row.identificationType,
    idNumberMasked: maskIdNumber(row.idNumberPrefix, row.idNumberLast4, row.idNumberEncrypted !== null),
    nationality: row.nationality,
    email: primary.get(row.id)?.email ?? null,
    phone: primary.get(row.id)?.phone ?? null,
    companies: links.get(row.id) ?? [],
    isActive: row.isActive,
    updatedAt: row.updatedAt,
  }));
}

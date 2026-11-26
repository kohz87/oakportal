import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { maskIdNumber } from "@/lib/crypto/id-number/mask-id-number";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { listContactsSchema } from "./schemas";

// Lists live contacts. Search matches full name, corporate name, email or phone.
// The mask comes from the stored prefix and last four characters; nothing is decrypted and no plain number is returned.
export async function listContacts(ctx: Ctx, input: unknown) {
  await requirePermission(ctx, "contacts", "read");
  const { search, contactType, limit = 50 } = parseOrThrow(listContactsSchema, input);
  const db = getScopedDb(ctx);
  const where: Prisma.ContactWhereInput = { deletedAt: null };
  if (contactType) where.contactType = contactType;
  if (search) {
    const detailHits = await db.contactDetail.findMany({
      where: { deletedAt: null, detailType: { in: ["EMAIL", "PHONE"] }, value: { contains: search, mode: "insensitive" } },
      select: { contactId: true },
    });
    const contactIds = detailHits.flatMap((d) => (d.contactId ? [d.contactId] : []));
    where.OR = [
      { fullName: { contains: search, mode: "insensitive" } },
      { corporateName: { contains: search, mode: "insensitive" } },
      { id: { in: contactIds } },
    ];
  }
  const rows = await db.contact.findMany({ where, orderBy: [{ fullName: "asc" }, { id: "asc" }], take: limit });
  return rows.map((row) => ({
    id: row.id,
    contactType: row.contactType,
    fullName: row.fullName,
    corporateName: row.corporateName,
    identificationType: row.identificationType,
    idNumberMasked: maskIdNumber(row.idNumberPrefix, row.idNumberLast4),
    isActive: row.isActive,
    updatedAt: row.updatedAt,
  }));
}

import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { hashIdNumber } from "@/lib/crypto/id-number/hash-id-number";
import { normalizeIdNumber } from "@/lib/crypto/id-number/normalize-id-number";
import { escapeLike } from "@/lib/db/escape-like";
import { getScopedDb } from "@/lib/db/scoped";

// The where clause for the contact list: live contacts, optionally one type and a search text (name, corporate name,
// email or phone; an exact ID number only when matchIdNumber is set, never for agents).
export async function buildContactWhere(
  ctx: Ctx,
  filters: { search?: string; contactType?: Prisma.ContactWhereInput["contactType"] },
  options: { matchIdNumber?: boolean } = {},
): Promise<Prisma.ContactWhereInput> {
  const db = getScopedDb(ctx);
  const where: Prisma.ContactWhereInput = { deletedAt: null };
  if (filters.contactType) where.contactType = filters.contactType;
  const search = filters.search;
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
      { fullName: { contains: escapeLike(search), mode: "insensitive" as const } },
      { corporateName: { contains: escapeLike(search), mode: "insensitive" as const } },
      { id: { in: contactIds } },
    ];
  }
  return where;
}

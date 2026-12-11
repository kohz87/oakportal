import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { hashIdNumber } from "@/lib/crypto/id-number/hash-id-number";
import { normalizeIdNumber } from "@/lib/crypto/id-number/normalize-id-number";
import { escapeLike } from "@/lib/db/escape-like";

// The where clause for the contact list: live contacts, optionally one type, those linked to one company, and a search text (name, corporate name,
// email or phone; an exact ID number or an ID's last four characters only when matchIdNumber is set, never for agents).
export async function buildContactWhere(
  ctx: Ctx,
  filters: { search?: string; contactType?: Prisma.ContactWhereInput["contactType"]; companyId?: string },
  options: { matchIdNumber?: boolean } = {},
): Promise<Prisma.ContactWhereInput> {
  const where: Prisma.ContactWhereInput = { deletedAt: null };
  if (filters.contactType) where.contactType = filters.contactType;
  if (filters.companyId) where.companyRelations = { some: { companyId: filters.companyId, deletedAt: null } };
  const search = filters.search;
  if (search) {
    const normalizedId = normalizeIdNumber(search);
    const idHash = options.matchIdNumber === true && ctx.actor !== "agent" && normalizedId.length >= 5 && /\d/.test(normalizedId) ? hashIdNumber(normalizedId) : null;
    // Four letters or digits can be the visible last four characters of an ID number (the list shows "S••••861G").
    const lastFour = options.matchIdNumber === true && ctx.actor !== "agent" && /^[A-Z0-9]{4}$/.test(normalizedId) ? normalizedId : null;
    where.OR = [
      ...(idHash ? [{ idNumberHash: idHash }] : []),
      ...(lastFour ? [{ idNumberLast4: lastFour }] : []),
      { fullName: { contains: escapeLike(search), mode: "insensitive" as const } },
      { corporateName: { contains: escapeLike(search), mode: "insensitive" as const } },
      // A relation filter, so the database matches the details: no list of ids is built in memory.
      { contactDetails: { some: { deletedAt: null, detailType: { in: ["EMAIL", "PHONE"] as const }, value: { contains: escapeLike(search), mode: "insensitive" as const } } } },
    ];
  }
  return where;
}

import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { escapeLike } from "@/lib/db/escape-like";

// Up to `limit` contacts for the search palette, ranked in the database: first those whose own name contains the text,
// then, only if room is left, those matched on an email or phone. Never matches an ID number. Needs contacts:read and
// stays inside the workspace.
export async function paletteContacts(ctx: Ctx, search: string, limit: number) {
  await requirePermission(ctx, "contacts", "read");
  const db = getScopedDb(ctx);
  const select = { id: true, fullName: true, corporateName: true } as const;
  const orderBy = [{ fullName: "asc" }, { id: "asc" }] as const;
  const own = await db.contact.findMany({
    where: { deletedAt: null, OR: [{ fullName: { contains: escapeLike(search), mode: "insensitive" } }, { corporateName: { contains: escapeLike(search), mode: "insensitive" } }] },
    orderBy: [...orderBy],
    take: limit,
    select,
  });
  if (own.length >= limit) return own;
  // One query: contacts (not deleted, not already listed) with a matching email or phone, by name, cut to the room left.
  const rest = await db.contact.findMany({
    where: {
      deletedAt: null,
      id: { notIn: own.map((row) => row.id) },
      contactDetails: { some: { deletedAt: null, detailType: { in: ["EMAIL", "PHONE"] }, value: { contains: escapeLike(search), mode: "insensitive" } } },
    },
    orderBy: [...orderBy],
    take: limit - own.length,
    select,
  });
  return [...own, ...rest];
}

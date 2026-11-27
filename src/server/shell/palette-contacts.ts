import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// Up to `limit` contacts for the search palette, ranked in the database: first those whose own name contains the text,
// then, only if room is left, those matched on an email or phone. Never matches an ID number. Needs contacts:read and
// stays inside the workspace.
export async function paletteContacts(ctx: Ctx, search: string, limit: number) {
  await requirePermission(ctx, "contacts", "read");
  const db = getScopedDb(ctx);
  const select = { id: true, fullName: true, corporateName: true } as const;
  const orderBy = [{ fullName: "asc" }, { id: "asc" }] as const;
  const own = await db.contact.findMany({
    where: { deletedAt: null, OR: [{ fullName: { contains: search, mode: "insensitive" } }, { corporateName: { contains: search, mode: "insensitive" } }] },
    orderBy: [...orderBy],
    take: limit,
    select,
  });
  if (own.length >= limit) return own;
  const hits = await db.contactDetail.findMany({
    where: { deletedAt: null, detailType: { in: ["EMAIL", "PHONE"] }, value: { contains: search, mode: "insensitive" } },
    select: { contactId: true },
    take: 50,
  });
  const ids = hits.flatMap((hit) => (hit.contactId ? [hit.contactId] : [])).filter((id) => !own.some((row) => row.id === id));
  if (ids.length === 0) return own;
  const rest = await db.contact.findMany({
    where: { deletedAt: null, id: { in: ids } },
    orderBy: [...orderBy],
    take: limit - own.length,
    select,
  });
  return [...own, ...rest];
}

import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The first email of each given contact (the ones the palette already found, so contacts:read was checked), keyed by contact id.
// It is the second line that tells two people with the same name apart.
export async function paletteContactEmails(ctx: Ctx, contactIds: string[]): Promise<Map<string, string>> {
  if (contactIds.length === 0) return new Map();
  const rows = await getScopedDb(ctx).contactDetail.findMany({
    where: { contactId: { in: contactIds }, deletedAt: null, detailType: "EMAIL" },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { contactId: true, value: true },
  });
  // Oldest last in the query, so the oldest email is the one kept for each person.
  return new Map(rows.flatMap((row) => (row.contactId ? [[row.contactId, row.value] as const] : [])));
}

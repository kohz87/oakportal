import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The live contacts of this workspace that have the email (any email detail, case not counted). The value is compared as a whole
// text ("equals"), so "_" and "%" in an email are plain characters and never a pattern.
export async function findContactIdsByEmail(ctx: Ctx, email: string): Promise<string[]> {
  const scoped = getScopedDb(ctx);
  const details = await scoped.contactDetail.findMany({
    where: { detailType: "EMAIL", deletedAt: null, contactId: { not: null }, value: { equals: email.trim(), mode: "insensitive" } },
    select: { contactId: true },
  });
  const ids = [...new Set(details.flatMap((row) => (row.contactId ? [row.contactId] : [])))];
  if (ids.length === 0) return [];
  const live = await scoped.contact.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true } });
  return live.map((row) => row.id);
}

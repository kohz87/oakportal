import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { screeningStatus, type ScreeningStatus } from "./screening-status";
import { standingResult } from "./standing-result";

export interface ContactStanding {
  status: ScreeningStatus;
  checkedOn: string | null;
  /** The result that counts, and when the newest one was recorded. */
  standingId: string | null;
  recordedAt: string | null;
}

// How each of these contacts stands after their own results, with the day of the newest check, by contact id. Only live contacts are in it, so that a page links to none that is gone.
export async function listScreeningStatuses(ctx: Ctx, contactIds: readonly string[]): Promise<Map<string, ContactStanding>> {
  await requirePermission(ctx, "contacts", "read");
  const db = getScopedDb(ctx);
  const [contacts, rows] = await Promise.all([
    db.contact.findMany({ where: { id: { in: [...contactIds] }, deletedAt: null }, select: { id: true } }),
    db.contactScreening.findMany({ where: { contactId: { in: [...contactIds] } }, select: { id: true, contactId: true, outcome: true, decision: true, checkedOn: true, createdAt: true } }),
  ]);
  return new Map(contacts.map(({ id }) => {
    const mine = rows.filter(({ contactId }) => contactId === id).map((row) => ({ ...row, checkedOn: row.checkedOn.toISOString().slice(0, 10), createdAt: row.createdAt.toISOString() }));
    return [id, { status: screeningStatus(mine), checkedOn: mine.map(({ checkedOn }) => checkedOn).sort().at(-1) ?? null, standingId: standingResult(mine)?.id ?? null, recordedAt: mine.map(({ createdAt }) => createdAt).sort().at(-1) ?? null }];
  }));
}

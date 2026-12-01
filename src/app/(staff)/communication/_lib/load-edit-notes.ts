import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { formatDate } from "@/lib/time/format-date";

// For each logged communication that was edited, "Edited by Mei Ling Tan, 1 Dec 2026", from its latest edit in the audit history
// (no extra column). Entries never edited are not in the map.
export async function loadEditNotes(ctx: Ctx, ids: readonly string[]): Promise<Map<string, string>> {
  const notes = new Map<string, string>();
  if (ids.length === 0) return notes;
  const rows = await getScopedDb(ctx).auditLog.findMany({
    where: { resource: "communication", action: "COMMUNICATION_UPDATED", resourceId: { in: [...ids] } },
    orderBy: [{ at: "desc" }, { id: "desc" }],
    select: { resourceId: true, at: true, actorName: true },
  });
  for (const row of rows) {
    if (row.resourceId && !notes.has(row.resourceId)) notes.set(row.resourceId, "Edited by " + (row.actorName || "someone") + ", " + formatDate(row.at));
  }
  return notes;
}

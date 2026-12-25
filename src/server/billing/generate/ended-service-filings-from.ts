import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { shiftDayKey } from "@/lib/deadlines/shift-day-key";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { isRealDayKey } from "@/lib/time/is-real-day-key";
import { formatDayKey } from "@/lib/time/format-day-key";

const ACTION = "BILLING_ENDED_SERVICES_FROM";

// The first filing day that is billed for a service that has ended. Earlier filings of ended services were never billed by the portal, so somebody may have
// invoiced them by hand: they stay as they are. The workspace's first billing run writes the day to its history, the day before that run, because the filings
// of that day have not had their night yet. Every later run reads it there, so a night that is missed loses nothing.
export async function endedServiceFilingsFrom(tx: ScopedTx, ctx: Ctx): Promise<string> {
  const written = await tx.auditLog.findFirst({ where: { resource: "billing", resourceId: ctx.workspaceId, action: ACTION }, orderBy: { at: "asc" }, select: { after: true } });
  const day = (written?.after as { from?: unknown } | null | undefined)?.from;
  if (typeof day === "string" && isRealDayKey(day)) return day;
  const from = shiftDayKey(singaporeDayKey(new Date()), -1);
  await writeAudit(tx, ctx, {
    action: ACTION,
    resource: "billing",
    resourceId: ctx.workspaceId,
    summary: "Filings made up to the end date of an ended service are billed from " + formatDayKey(from) + "; earlier ones are left as they are",
    after: { from },
  });
  return from;
}

import type { NotificationItem } from "@/components/shell/types";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { formatDate } from "@/lib/time/format";
import { NOTIFICATION_SOURCE_CAP } from "./notification-cap";

const RECENT_DAYS = 14;

// Envelopes a signer declined in the last two weeks, newest first.
export async function declinedEnvelopeNotices(ctx: Ctx): Promise<NotificationItem[]> {
  await requirePermission(ctx, "esigning", "read");
  const since = new Date(Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000);
  const rows = await getScopedDb(ctx).esigningEnvelope.findMany({
    where: { status: "DECLINED", deletedAt: null, updatedAt: { gte: since } },
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    take: NOTIFICATION_SOURCE_CAP,
    select: { id: true, title: true, updatedAt: true },
  });
  return rows.map((row) => ({
    id: "envelope-" + row.id,
    title: "Declined: " + row.title,
    detail: formatDate(row.updatedAt),
    href: "/documents/esigning/" + row.id,
  }));
}

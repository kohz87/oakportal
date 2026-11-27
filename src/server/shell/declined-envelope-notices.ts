import type { NotificationItem } from "@/components/shell/types";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import { requirePermission } from "@/lib/permissions/require-permission";
import { formatRelativeDate } from "@/lib/time/format";
import { NOTIFICATION_SOURCE_CAP } from "./notification-cap";

const RECENT_DAYS = 14;

// Envelopes a signer declined in the last two weeks, newest first ("Priya Raman declined an envelope", with the
// company and the day under it).
export async function declinedEnvelopeNotices(ctx: Ctx): Promise<NotificationItem[]> {
  await requirePermission(ctx, "esigning", "read");
  const since = new Date(Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000);
  const db = getScopedDb(ctx);
  const rows = await db.esigningEnvelope.findMany({
    where: { status: "DECLINED", deletedAt: null, updatedAt: { gte: since } },
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    take: NOTIFICATION_SOURCE_CAP,
    select: { id: true, companyId: true, updatedAt: true },
  });
  if (rows.length === 0) return [];
  const companyIds = rows.flatMap((row) => (row.companyId ? [row.companyId] : []));
  const [signers, companies] = await Promise.all([
    db.esigningEnvelopeRecipient.findMany({
      where: { envelopeId: { in: rows.map((row) => row.id) }, status: "DECLINED", removedAt: null },
      orderBy: [{ declinedAt: "desc" }, { id: "asc" }],
      select: { envelopeId: true, name: true },
    }),
    companyIds.length > 0 ? db.company.findMany({ where: { id: { in: companyIds } }, select: { id: true, name: true } }) : [],
  ]);
  return rows.map((row) => {
    const signer = signers.find((item) => item.envelopeId === row.id);
    const company = companies.find((item) => item.id === row.companyId);
    return {
      id: "envelope-" + row.id,
      title: (signer?.name ?? "A signer") + " declined an envelope",
      detail: (company ? shortCompanyName(company.name) + " · " : "") + formatRelativeDate(row.updatedAt),
      href: "/documents/esigning/" + row.id,
    };
  });
}

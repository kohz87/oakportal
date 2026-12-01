import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { MANUAL_CHANNELS } from "../communication/schemas";

const ID_CAP = 1000;

// The ids of a company's calls, meetings and notes logged by hand, for a caller who may read communication (or audit); null when the
// caller may not. Newest ID_CAP only. A removed entry is no longer a row, so its history is found through the company id kept in the
// audit entry instead.
export async function loadCompanyCommunicationIds(ctx: Ctx, companyId: string): Promise<string[] | null> {
  const [audit, communication] = await Promise.all([hasPermission(ctx, "audit", "read"), hasPermission(ctx, "communication", "read")]);
  if (!audit && !communication) return null;
  const rows = await getScopedDb(ctx).communication.findMany({
    where: { companyId, channel: { in: [...MANUAL_CHANNELS] } },
    orderBy: { createdAt: "desc" },
    take: ID_CAP,
    select: { id: true },
  });
  return rows.map((row) => row.id);
}

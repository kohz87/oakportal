import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { REQUEST_RESOURCE } from "./request-resource";

// Open requests whose next reminder is due. The reminder job calls this with a system ctx for one workspace.
export async function listDueReminderRequests(ctx: Ctx, now: Date): Promise<{ id: string }[]> {
  await requirePermission(ctx, REQUEST_RESOURCE, "read");
  return getScopedDb(ctx).clientRequest.findMany({
    where: {
      remindersEnabled: true,
      company: { deletedAt: null },
      sentAt: { not: null },
      nextReminderAt: { lte: now },
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      status: { in: ["REQUEST_WAITING_CLIENT", "REQUEST_IN_PROGRESS"] },
    },
    select: { id: true },
    orderBy: { nextReminderAt: "asc" },
    take: 200,
  });
}

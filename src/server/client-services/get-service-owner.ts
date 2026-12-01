import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

export interface ServiceOwner {
  companyId: string;
  companyName: string;
  /** True when the service was removed (soft-deleted); it is then shown read-only. */
  archived: boolean;
  /** The client's owner (a user id), or null when it has none. */
  ownerUserId: string | null;
}

// Which company a client service belongs to, by service id alone: live (active, paused, ended) or removed. The drawer
// uses it so a link from a company page opens whatever the status switch or search shows. Null when there is no such service.
export async function getServiceOwner(ctx: Ctx, serviceId: string): Promise<ServiceOwner | null> {
  await requirePermission(ctx, "services", "read");
  const scoped = getScopedDb(ctx);
  const service = await scoped.clientService.findFirst({
    where: { id: serviceId },
    select: { companyId: true, deletedAt: true },
  });
  if (!service) return null;
  const company = await scoped.company.findFirst({ where: { id: service.companyId }, select: { name: true, ownerUserId: true } });
  if (!company) return null;
  return { companyId: service.companyId, companyName: company.name, archived: service.deletedAt !== null, ownerUserId: company.ownerUserId };
}

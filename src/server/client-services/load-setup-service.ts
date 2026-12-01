import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";

// The service whose deadlines are being set up. Only a live, active service can have deadlines set up (the reconcile itself would
// also plan for a paused or ended one).
export async function loadSetupService(ctx: Ctx, serviceId: string) {
  const service = await getScopedDb(ctx).clientService.findFirst({
    where: { id: serviceId, deletedAt: null },
    select: { id: true, companyId: true, serviceVariantId: true, status: true },
  });
  if (!service) throw new NotFoundError("Service not found.");
  if (service.status !== "ACTIVE") throw new ConflictError("Deadlines can only be set up for an active service.");
  return service;
}

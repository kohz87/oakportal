import type { Ctx } from "@/lib/ctx/types";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { triggerDeadlineReconcile } from "@/server/client-services/trigger-deadline-reconcile";

// Links the service the company already has for this variant (needs services:read), or creates it (assignServiceVariant,
// which needs services:create and checks again under a lock per company and variant). When someone else creates it between
// the look and the create, that one is linked instead.
export async function findOrCreateService(ctx: Ctx, companyId: string, variantId: string): Promise<{ serviceId: string; created: boolean }> {
  const findExisting = () =>
    getScopedDb(ctx).clientService.findFirst({
      where: { companyId, serviceVariantId: variantId, deletedAt: null, status: { not: "ENDED" } },
      select: { id: true },
    });
  const adopt = async (id: string) => {
    await requirePermission(ctx, "services", "read");
    return { serviceId: id, created: false };
  };
  const existing = await findExisting();
  if (existing) return adopt(existing.id);
  try {
    const result = await assignServiceVariant(ctx, { companyId, serviceVariantId: variantId, startDate: singaporeDayKey(new Date()), parameterValues: {} });
    if (!("service" in result)) throw new ValidationError("The service could not be created.");
    // The service is committed: give it its deadlines now instead of waiting for the nightly run. Never throws.
    await triggerDeadlineReconcile(ctx.workspaceId, { clientServiceId: result.service.id });
    return { serviceId: result.service.id, created: true };
  } catch (err) {
    // Someone else created it between our look and our create: link theirs.
    if (!(err instanceof ConflictError)) throw err;
    const raced = await findExisting();
    if (!raced) throw err;
    return adopt(raced.id);
  }
}

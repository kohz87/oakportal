import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertScopeAvailable } from "@/server/templates/clear/assert-scope-available";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertMayBeScope } from "@/server/templates/library/assert-may-be-scope";
import { updateServiceVariantSchema } from "./schemas";
import { proposeCatalogWrite } from "./propose-catalog-write";
import { toServiceVariantDto } from "./to-service-variant-dto";

// Changes a live variant. A material change (name, cadence, label, family or monitoring) bumps the version.
export async function updateServiceVariant(ctx: Ctx, input: unknown) {
  const { variantId, ...patch } = parseOrThrow(updateServiceVariantSchema, input);
  await requirePermission(ctx, "catalog", "update");
  if (ctx.actor === "agent") {
    return proposeCatalogWrite(
      ctx,
      { operation: "variant.update", variantId, input: patch } as Prisma.InputJsonObject,
      "Drafted by " + (ctx.actorName ?? "agent") + ": update service variant " + variantId,
    );
  }
  try {
    return await getScopedDb(ctx).$transaction(async (tx) => {
      const before = await tx.serviceVariant.findFirst({ where: { id: variantId, deletedAt: null } });
      if (!before) throw new NotFoundError("Service variant not found.");
      if (patch.familyId !== undefined && patch.familyId !== before.familyId) {
        const family = await tx.serviceFamily.findFirst({ where: { id: patch.familyId, deletedAt: null }, select: { id: true } });
        if (!family) throw new NotFoundError("Service family not found.");
      }
      // Only a changed scope is checked: a variant may keep a scope that went to the recycle bin after it was chosen.
      if (patch.sowPartialId && patch.sowPartialId !== before.sowPartialId) {
        await assertScopeAvailable(tx, ctx.workspaceId, patch.sowPartialId);
        await assertMayBeScope(tx, ctx.workspaceId, patch.sowPartialId);
      }
      const cadence = patch.serviceCadence ?? before.serviceCadence;
      const label = cadence === "CUSTOM" ? (patch.customCadenceLabel !== undefined ? patch.customCadenceLabel : before.customCadenceLabel) : null;
      if (cadence === "CUSTOM" && !label) {
        throw new ValidationError("Custom cadence label is required.", { customCadenceLabel: ["Custom cadence label is required"] });
      }
      const material =
        (patch.name !== undefined && patch.name !== before.name) ||
        (patch.familyId !== undefined && patch.familyId !== before.familyId) ||
        cadence !== before.serviceCadence ||
        label !== before.customCadenceLabel ||
        (patch.monitoringProfiles !== undefined && [...patch.monitoringProfiles].sort().join() !== [...before.monitoringProfiles].sort().join());
      const after = await tx.serviceVariant.update({
        where: { id: variantId },
        data: { ...patch, serviceCadence: cadence, customCadenceLabel: label, ...(material ? { version: { increment: 1 } } : {}) },
      });
      await writeAudit(tx, ctx, {
        action: "SERVICE_VARIANT_UPDATED",
        resource: "catalog",
        resourceId: variantId,
        summary: "Updated service variant " + after.name,
        before: { name: before.name, serviceCadence: before.serviceCadence, version: before.version },
        after: { name: after.name, serviceCadence: after.serviceCadence, version: after.version },
      });
      return toServiceVariantDto(after);
    });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") {
      throw new ConflictError("A service variant with this code already exists.");
    }
    throw err;
  }
}

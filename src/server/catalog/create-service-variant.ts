import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertMayBeScope } from "@/server/templates/library/assert-may-be-scope";
import { assertScopeAvailable } from "@/server/templates/clear/assert-scope-available";
import { createServiceVariantSchema } from "./schemas";
import { proposeCatalogWrite } from "./propose-catalog-write";
import { toServiceVariantDto } from "./to-service-variant-dto";

// Creates a variant inside a live family. New variants start at version 1.
export async function createServiceVariant(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(createServiceVariantSchema, input);
  await requirePermission(ctx, "catalog", "create");
  if (ctx.actor === "agent") {
    return proposeCatalogWrite(
      ctx,
      { operation: "variant.create", input: data } as Prisma.InputJsonObject,
      "Drafted by " + (ctx.actorName ?? "agent") + ": create service variant " + data.name,
    );
  }
  try {
    return await getScopedDb(ctx).$transaction(async (tx) => {
      const family = await tx.serviceFamily.findFirst({ where: { id: data.familyId, deletedAt: null }, select: { id: true } });
      if (!family) throw new NotFoundError("Service family not found.");
      if (data.sowPartialId) {
        await assertScopeAvailable(tx, ctx.workspaceId, data.sowPartialId);
        await assertMayBeScope(tx, ctx.workspaceId, data.sowPartialId);
      }
      const row = await tx.serviceVariant.create({
        data: {
          ...data,
          customCadenceLabel: data.serviceCadence === "CUSTOM" ? data.customCadenceLabel ?? null : null,
          workspaceId: ctx.workspaceId,
        },
      });
      await writeAudit(tx, ctx, {
        action: "SERVICE_VARIANT_CREATED",
        resource: "catalog",
        resourceId: row.id,
        summary: "Created service variant " + row.name,
        after: { code: row.code, name: row.name, serviceCadence: row.serviceCadence, version: row.version },
      });
      return toServiceVariantDto(row);
    });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") {
      throw new ConflictError("A service variant with this code already exists.");
    }
    throw err;
  }
}

import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { updateServiceFamilySchema } from "./schemas";
import { proposeCatalogWrite } from "./propose-catalog-write";
import { toServiceFamilyDto } from "./to-service-family-dto";

// Changes a live service family. Archived families are not edited.
export async function updateServiceFamily(ctx: Ctx, input: unknown) {
  const { familyId, ...patch } = parseOrThrow(updateServiceFamilySchema, input);
  await requirePermission(ctx, "catalog", "update");
  if (ctx.actor === "agent") {
    return proposeCatalogWrite(
      ctx,
      { operation: "family.update", familyId, input: patch } as Prisma.InputJsonObject,
      "Drafted by " + (ctx.actorName ?? "agent") + ": update service family " + familyId,
    );
  }
  try {
    return await getScopedDb(ctx).$transaction(async (tx) => {
      const before = await tx.serviceFamily.findFirst({ where: { id: familyId, deletedAt: null } });
      if (!before) throw new NotFoundError("Service family not found.");
      const after = await tx.serviceFamily.update({ where: { id: familyId }, data: patch });
      await writeAudit(tx, ctx, {
        action: "SERVICE_FAMILY_UPDATED",
        resource: "catalog",
        resourceId: familyId,
        summary: "Updated service family " + after.name,
        before: { code: before.code, name: before.name, isActive: before.isActive },
        after: { code: after.code, name: after.name, isActive: after.isActive },
      });
      return toServiceFamilyDto(after);
    });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") {
      throw new ConflictError("A service family with this code already exists.");
    }
    throw err;
  }
}

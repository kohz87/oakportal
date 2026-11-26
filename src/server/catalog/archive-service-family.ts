import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { archiveServiceFamilySchema } from "./schemas";
import { proposeCatalogWrite } from "./propose-catalog-write";

// Archives a family. Blocked while it still has live variants, so no active variant loses its family.
export async function archiveServiceFamily(ctx: Ctx, input: unknown) {
  const { familyId, reason } = parseOrThrow(archiveServiceFamilySchema, input);
  await requirePermission(ctx, "catalog", "delete");
  if (ctx.actor === "agent") {
    return proposeCatalogWrite(ctx, { operation: "family.archive", familyId, reason: reason ?? null } as Prisma.InputJsonObject, "Drafted by " + (ctx.actorName ?? "agent") + ": archive service family " + familyId);
  }
  await getScopedDb(ctx).$transaction(async (tx) => {
    const family = await tx.serviceFamily.findFirst({ where: { id: familyId, deletedAt: null } });
    if (!family) throw new NotFoundError("Service family not found.");
    const live = await tx.serviceVariant.count({ where: { familyId, deletedAt: null } });
    if (live > 0) throw new ConflictError("Archive the variants in this family before archiving the family.");
    await tx.serviceFamily.update({ where: { id: familyId }, data: { isActive: false, deletedAt: new Date() } });
    await writeAudit(tx, ctx, {
      action: "SERVICE_FAMILY_ARCHIVED",
      resource: "catalog",
      resourceId: familyId,
      summary: "Archived service family " + family.name + (reason ? ": " + reason : ""),
      before: { isActive: family.isActive },
      after: { isActive: false },
    });
  });
  return { id: familyId, archived: true as const };
}

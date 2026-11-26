import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { archiveServiceVariantSchema } from "./schemas";
import { proposeCatalogWrite } from "./propose-catalog-write";

// Archives a variant. Existing client services keep their link to it; the variant just stops being offered.
export async function archiveServiceVariant(ctx: Ctx, input: unknown) {
  const { variantId, reason } = parseOrThrow(archiveServiceVariantSchema, input);
  await requirePermission(ctx, "catalog", "delete");
  if (ctx.actor === "agent") {
    return proposeCatalogWrite(ctx, { operation: "variant.archive", variantId, reason: reason ?? null } as Prisma.InputJsonObject, "Drafted by " + (ctx.actorName ?? "agent") + ": archive service variant " + variantId);
  }
  await getScopedDb(ctx).$transaction(async (tx) => {
    const variant = await tx.serviceVariant.findFirst({ where: { id: variantId, deletedAt: null } });
    if (!variant) throw new NotFoundError("Service variant not found.");
    await tx.serviceVariant.update({ where: { id: variantId }, data: { isActive: false, deletedAt: new Date() } });
    await writeAudit(tx, ctx, {
      action: "SERVICE_VARIANT_ARCHIVED",
      resource: "catalog",
      resourceId: variantId,
      summary: "Archived service variant " + variant.name + (reason ? ": " + reason : ""),
      before: { isActive: variant.isActive, version: variant.version },
      after: { isActive: false },
    });
  });
  return { id: variantId, archived: true as const };
}

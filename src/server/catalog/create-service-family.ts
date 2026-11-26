import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { createServiceFamilySchema } from "./schemas";
import { proposeCatalogWrite } from "./propose-catalog-write";
import { toServiceFamilyDto } from "./to-service-family-dto";

// Creates a service family. The code is stored upper-case and is unique in the workspace.
export async function createServiceFamily(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(createServiceFamilySchema, input);
  await requirePermission(ctx, "catalog", "create");
  if (ctx.actor === "agent") {
    return proposeCatalogWrite(
      ctx,
      { operation: "family.create", input: data } as Prisma.InputJsonObject,
      "Drafted by " + (ctx.actorName ?? "agent") + ": create service family " + data.name,
    );
  }
  try {
    return await getScopedDb(ctx).$transaction(async (tx) => {
      const row = await tx.serviceFamily.create({ data: { ...data, workspaceId: ctx.workspaceId } });
      await writeAudit(tx, ctx, {
        action: "SERVICE_FAMILY_CREATED",
        resource: "catalog",
        resourceId: row.id,
        summary: "Created service family " + row.name,
        after: { code: row.code, name: row.name, isActive: row.isActive },
      });
      return toServiceFamilyDto(row);
    });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") {
      throw new ConflictError("A service family with this code already exists.");
    }
    throw err;
  }
}

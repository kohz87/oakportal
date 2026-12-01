import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { Prisma } from "@/generated/prisma/client";
import { newResponsesFrom } from "./new-responses-from";

// The responses waiting for a person, form by form (forms with none are left out): the numbers that add up to the Forms tab badge.
export async function countNewResponsesByForm(ctx: Ctx): Promise<Map<string, number>> {
  await requirePermission(ctx, "forms", "read");
  const rows = await getScopedDb(ctx).$queryRaw<{ formId: string; n: number }[]>(
    Prisma.sql`SELECT s."formId" AS "formId", COUNT(*)::int AS n ${newResponsesFrom(ctx.workspaceId)} GROUP BY s."formId"`,
  );
  return new Map(rows.map((row) => [row.formId, row.n]));
}

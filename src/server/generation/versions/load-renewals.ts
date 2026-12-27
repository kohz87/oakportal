import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

const versionSchema = z.object({ version: z.number().int().nullable() });

export type Renewal = { at: Date; text: string };

// When these documents took a newer text of their template, because the one their batch was started with couldn't be printed, and that in words, oldest first (renew-batch-item.ts writes it in the audit log). The caller checks permissions.
export async function loadRenewals(ctx: Ctx, documentIds: readonly string[]): Promise<Map<string, Renewal[]>> {
  if (documentIds.length === 0) return new Map();
  const rows = await getScopedDb(ctx).auditLog.findMany({
    where: { resource: "generation", resourceId: { in: [...documentIds] }, action: "GENERATION_TEMPLATE_RENEWED" },
    orderBy: { at: "asc" },
    select: { resourceId: true, at: true, before: true, after: true },
  });
  const found = new Map<string, Renewal[]>();
  for (const { resourceId, at, before, after } of rows) {
    const to = versionSchema.safeParse(after).data?.version;
    if (!resourceId || !to) continue;
    const from = versionSchema.safeParse(before).data?.version;
    const text = "Made from version " + to + " of the template; " + (from ? "version " + from : "the one before") + " couldn't be printed";
    found.set(resourceId, [...(found.get(resourceId) ?? []), { at, text }]);
  }
  return found;
}

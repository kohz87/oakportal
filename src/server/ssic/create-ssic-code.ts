import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { createSsicCodeSchema } from "./schemas";

const DUPLICATE_MESSAGE = "That code is already in the list.";
const ARCHIVED_DUPLICATE_MESSAGE = "That code is already in the list. Restore it from Archived.";

// Adds a code to the workspace's SSIC list. A code already in the list, archived or not, is refused.
export async function createSsicCode(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  const data = parseOrThrow(createSsicCodeSchema, input);
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot change the SSIC list.");
  await requirePermission(ctx, "catalog", "create");
  try {
    return await getScopedDb(ctx).$transaction(async (tx) => {
      const existing = await tx.ssicCode.findFirst({ where: { code: data.code } });
      if (existing) {
        const message = existing.archivedAt ? ARCHIVED_DUPLICATE_MESSAGE : DUPLICATE_MESSAGE;
        throw new ConflictError(message, { code: [message] });
      }
      const row = await tx.ssicCode.create({
        data: { workspaceId: ctx.workspaceId, code: data.code, description: data.description },
      });
      await writeAudit(tx, ctx, {
        action: "SSIC_CODE_ADDED",
        resource: "catalog",
        resourceId: row.id,
        summary: "Added SSIC code " + row.code,
        after: { code: row.code, description: row.description },
      });
      return { id: row.id };
    });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") {
      throw new ConflictError(DUPLICATE_MESSAGE, { code: [DUPLICATE_MESSAGE] });
    }
    throw err;
  }
}

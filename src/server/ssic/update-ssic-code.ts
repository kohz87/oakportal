import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { updateSsicCodeSchema } from "./schemas";

const DUPLICATE_MESSAGE = "That code is already in the list.";

// Changes a code's description, or its code when no other row holds the new one. Nothing is written when nothing changed.
// Companies that already hold the old code keep it: their codes are plain text.
export async function updateSsicCode(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  const data = parseOrThrow(updateSsicCodeSchema, input);
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot change the SSIC list.");
  await requirePermission(ctx, "catalog", "update");
  try {
    return await getScopedDb(ctx).$transaction(async (tx) => {
      const before = await tx.ssicCode.findFirst({ where: { id: data.ssicId } });
      if (!before) throw new NotFoundError("SSIC code not found.");
      if (data.code !== before.code) {
        const clash = await tx.ssicCode.findFirst({ where: { code: data.code, id: { not: before.id } } });
        if (clash) throw new ConflictError(DUPLICATE_MESSAGE, { code: [DUPLICATE_MESSAGE] });
      }
      if (data.code === before.code && data.description === before.description) return { id: before.id };
      const after = await tx.ssicCode.update({
        where: { id: before.id },
        data: { code: data.code, description: data.description },
      });
      await writeAudit(tx, ctx, {
        action: "SSIC_CODE_CHANGED",
        resource: "catalog",
        resourceId: after.id,
        summary:
          after.code === before.code
            ? "Changed the description of SSIC code " + after.code
            : "Changed SSIC code " + before.code + " to " + after.code,
        before: { code: before.code, description: before.description },
        after: { code: after.code, description: after.description },
      });
      return { id: after.id };
    });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") {
      throw new ConflictError(DUPLICATE_MESSAGE, { code: [DUPLICATE_MESSAGE] });
    }
    throw err;
  }
}

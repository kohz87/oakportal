import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { PreparedTemplate } from "./prepare-template-write";
import type { PartialInput } from "./schemas";
import { writePartialVersion } from "./versions/write-partial-version";

// Inserts a partial, its first version and its audit entry in one transaction.
export async function insertPartial(ctx: Ctx, userId: string, data: PartialInput, prepared: PreparedTemplate) {
  return getScopedDb(ctx).$transaction(async (tx) => {
    const row = await tx.templatePartial.create({
      data: {
        workspaceId: ctx.workspaceId,
        name: data.name,
        displayName: data.displayName,
        description: data.description,
        category: data.category,
        content: prepared.content,
        contentJson: prepared.contentJson,
        placeholders: prepared.placeholders,
        createdById: userId,
      },
    });
    await writePartialVersion(tx, ctx, { before: null, after: row, reason: "created" });
    await writeAudit(tx, ctx, {
      action: "PARTIAL_CREATED",
      resource: "partials",
      resourceId: row.id,
      summary: "Created partial " + row.name,
      after: { name: row.name, category: row.category },
    });
    return row;
  });
}

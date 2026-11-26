import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { PreparedTemplate } from "./prepare-template-write";
import type { PartialInput } from "./schemas";

// Inserts a partial and its audit entry in one transaction.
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

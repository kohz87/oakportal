import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { storedSettingsJson } from "./library/stored-settings-json";
import type { PreparedTemplate } from "./prepare-template-write";
import type { PartialInput } from "./schemas";
import { writePartialVersion } from "./versions/write-partial-version";

// Inserts a section of the library, its first version and its audit entry in the caller's transaction.
export async function insertPartial(tx: ScopedTx, ctx: Ctx, userId: string, data: Omit<PartialInput, "contentJson">, prepared: PreparedTemplate) {
  const row = await tx.templatePartial.create({
    data: {
      workspaceId: ctx.workspaceId,
      name: data.name,
      displayName: data.displayName,
      header: data.header || null,
      description: data.description,
      category: data.category,
      content: prepared.content,
      contentJson: prepared.contentJson,
      placeholders: prepared.placeholders,
      settings: storedSettingsJson(data.settings, data.category),
      createdById: userId,
    },
  });
  await writePartialVersion(tx, ctx, { before: null, after: row, reason: "created" });
  await writeAudit(tx, ctx, {
    action: "PARTIAL_CREATED",
    resource: "partials",
    resourceId: row.id,
    summary: "Created section " + row.name,
    after: { name: row.name, category: row.category },
  });
  return row;
}

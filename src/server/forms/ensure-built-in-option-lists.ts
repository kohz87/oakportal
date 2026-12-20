import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { BUILT_IN_OPTION_LISTS } from "./built-in-option-lists";
import { buildOptionListRow } from "./build-option-list-row";

// Adds the protected lists the workspace does not have yet. Never edits a row that exists (an imported list with the same key is
// left as it is). Returns how many lists were added. Called by a server action when a person opens the lists dialog.
export async function ensureBuiltInOptionLists(ctx: Ctx): Promise<number> {
  await requirePermission(ctx, "forms", "update");
  const scoped = getScopedDb(ctx);
  const existing = await scoped.formOptionPreset.findMany({
    where: { builtInKey: { in: BUILT_IN_OPTION_LISTS.map((list) => list.builtInKey) } },
    select: { builtInKey: true },
  });
  const have = new Set(existing.map((row) => row.builtInKey));
  const missing = BUILT_IN_OPTION_LISTS.filter((list) => !have.has(list.builtInKey));
  if (missing.length === 0) return 0;
  return scoped.$transaction(async (tx) => {
    const result = await tx.formOptionPreset.createMany({
      data: missing.map((list) => buildOptionListRow(list, ctx.workspaceId, ctx.userId)),
      skipDuplicates: true,
    });
    if (result.count > 0) {
      await writeAudit(tx, ctx, {
        action: "FORM_OPTION_LISTS_ADDED",
        resource: "forms",
        summary: "Added " + result.count + " built-in option lists",
      });
    }
    return result.count;
  });
}

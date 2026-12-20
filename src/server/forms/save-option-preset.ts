import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { saveOptionPresetSchema } from "./schemas";
import { normalizePresetKey } from "./normalize-preset-key";
import { toInputJson } from "./to-input-json";

// Creates a reusable option list, or renames and rewrites one. Protected built-in lists cannot be changed.
export async function saveOptionPreset(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(saveOptionPresetSchema, input);
  await requirePermission(ctx, "forms", "update");
  const scoped = getScopedDb(ctx);
  const normalizedKey = normalizePresetKey(data.name);
  const duplicate = await scoped.formOptionPreset.findFirst({ where: { normalizedKey }, select: { id: true } });
  if (duplicate && duplicate.id !== data.presetId) throw new ConflictError("A list with this name already exists.");
  const fields = {
    name: data.name,
    normalizedKey,
    options: toInputJson(data.options),
    optionCount: data.options.length,
    updatedById: ctx.userId,
  };
  return scoped.$transaction(async (tx) => {
    let presetId = data.presetId;
    if (presetId) {
      const existing = await tx.formOptionPreset.findFirst({ where: { id: presetId } });
      if (!existing) throw new NotFoundError("That list was not found.");
      if (existing.isProtected) throw new PermissionError("Built-in lists cannot be changed.");
      await tx.formOptionPreset.updateMany({ where: { id: presetId }, data: fields });
    } else {
      presetId = newId();
      await tx.formOptionPreset.create({ data: { id: presetId, workspaceId: ctx.workspaceId, createdById: ctx.userId, ...fields } });
    }
    await writeAudit(tx, ctx, {
      action: "FORM_OPTION_LIST_SAVED",
      resource: "forms",
      resourceId: presetId,
      summary: "Saved option list " + data.name,
    });
    return { id: presetId };
  });
}

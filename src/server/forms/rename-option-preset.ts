import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { normalizePresetKey } from "./normalize-preset-key";
import { renameOptionPresetSchema } from "./option-preset-schemas";

// Renames a list. Built-in lists keep their names; another list's key cannot be taken.
export async function renameOptionPreset(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  const data = parseOrThrow(renameOptionPresetSchema, input);
  await requirePermission(ctx, "forms", "update");
  const normalizedKey = normalizePresetKey(data.name);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const preset = await tx.formOptionPreset.findFirst({ where: { id: data.presetId } });
    if (!preset) throw new NotFoundError("That list was not found.");
    if (preset.isProtected) throw new PermissionError("Built-in lists cannot be renamed.");
    const clash = await tx.formOptionPreset.findFirst({ where: { normalizedKey, NOT: { id: preset.id } }, select: { id: true } });
    if (clash) throw new ConflictError("A list with this name already exists.");
    await tx.formOptionPreset.updateMany({
      where: { id: preset.id },
      data: { name: data.name, normalizedKey, updatedById: ctx.userId },
    });
    await writeAudit(tx, ctx, {
      action: "FORM_OPTION_LIST_RENAMED",
      resource: "forms",
      resourceId: preset.id,
      summary: "Renamed option list " + preset.name + " to " + data.name,
    });
    return { id: preset.id };
  });
}

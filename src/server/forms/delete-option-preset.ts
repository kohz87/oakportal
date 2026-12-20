import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { countPresetUsage } from "./count-preset-usage";
import { deleteOptionPresetSchema } from "./option-preset-schemas";

// Deletes a list nobody uses. Built-in lists cannot be deleted; a list used by questions (linked or copied) is refused with the count.
export async function deleteOptionPreset(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  const data = parseOrThrow(deleteOptionPresetSchema, input);
  await requirePermission(ctx, "forms", "update");
  const scoped = getScopedDb(ctx);
  const preset = await scoped.formOptionPreset.findFirst({ where: { id: data.presetId } });
  if (!preset) throw new NotFoundError("That list was not found.");
  if (preset.isProtected) throw new PermissionError("Built-in lists cannot be deleted.");
  const used = (await countPresetUsage(scoped, [preset.id]))[preset.id] ?? 0;
  if (used > 0) {
    throw new ConflictError("This list is used by " + used + (used === 1 ? " question." : " questions."));
  }
  return scoped.$transaction(async (tx) => {
    await tx.formOptionPreset.deleteMany({ where: { id: preset.id } });
    await writeAudit(tx, ctx, {
      action: "FORM_OPTION_LIST_DELETED",
      resource: "forms",
      resourceId: preset.id,
      summary: "Deleted option list " + preset.name,
    });
    return { id: preset.id };
  });
}

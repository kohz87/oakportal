import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { WriteResult } from "@/lib/proposals/write-result";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { normalizePresetName } from "./normalize-preset-name";
import { requirePersonWriter } from "./require-person-writer";
import { presetInputSchema } from "./schemas";

// Creates or renames a preset and sets its templates in order. Every template must be live in the workspace.
export async function savePreset(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(presetInputSchema, input);
  const userId = requirePersonWriter(ctx);
  await requirePermission(ctx, "templates", data.id ? "update" : "create");
  const uniqueIds = [...new Set(data.templateIds)];
  const live = await getScopedDb(ctx).documentTemplate.findMany({
    where: { id: { in: uniqueIds }, deletedAt: null },
    select: { id: true },
  });
  if (live.length !== uniqueIds.length) throw new ValidationError("Some templates were not found.", { templateIds: ["Choose live templates."] });
  try {
    const row = await getScopedDb(ctx).$transaction(async (tx) => {
      const normalizedName = normalizePresetName(data.name);
      const preset = data.id
        ? await tx.documentTemplatePreset.update({
            where: { id: data.id },
            data: { name: data.name, normalizedName, version: { increment: 1 }, updatedById: userId },
          })
        : await tx.documentTemplatePreset.create({
            data: { workspaceId: ctx.workspaceId, name: data.name, normalizedName, createdById: userId, updatedById: userId },
          });
      await tx.documentTemplatePresetItem.deleteMany({ where: { presetId: preset.id } });
      for (const [index, templateId] of uniqueIds.entries()) {
        await tx.documentTemplatePresetItem.create({
          data: { workspaceId: ctx.workspaceId, presetId: preset.id, templateId, displayOrder: index + 1 },
        });
      }
      await writeAudit(tx, ctx, {
        action: data.id ? "PRESET_UPDATED" : "PRESET_CREATED",
        resource: "templates",
        resourceId: preset.id,
        summary: (data.id ? "Saved preset " : "Created preset ") + preset.name,
        after: { templateCount: uniqueIds.length },
      });
      return preset;
    });
    return { kind: "done", value: row } satisfies WriteResult<typeof row>;
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === "P2002") throw new ConflictError("A preset with this name already exists.");
    if (code === "P2025") throw new NotFoundError("Preset not found.");
    throw err;
  }
}

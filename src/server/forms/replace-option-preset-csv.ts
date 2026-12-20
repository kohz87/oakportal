import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parsePresetCsv } from "./parse-preset-csv";
import { replaceOptionPresetCsvSchema } from "./option-preset-schemas";
import { toInputJson } from "./to-input-json";

// Replaces a list's options from CSV. Questions linked to the list follow at once: they read the list when they are shown.
export async function replaceOptionPresetCsv(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  const data = parseOrThrow(replaceOptionPresetCsvSchema, input);
  await requirePermission(ctx, "forms", "update");
  const parsed = parsePresetCsv(data.csv);
  if (parsed.errors.length > 0) {
    const lines = parsed.errors.slice(0, 20).map((error) => (error.row > 0 ? "Row " + error.row + ": " : "") + error.message);
    throw new ValidationError("The list could not be replaced.", { csv: lines });
  }
  return getScopedDb(ctx).$transaction(async (tx) => {
    const preset = await tx.formOptionPreset.findFirst({ where: { id: data.presetId } });
    if (!preset) throw new NotFoundError("That list was not found.");
    if (!preset.allowCsvReplace || preset.builtInKey === "ssic") throw new PermissionError("This list cannot be replaced.");
    await tx.formOptionPreset.updateMany({
      where: { id: preset.id },
      data: { options: toInputJson(parsed.options), optionCount: parsed.options.length, updatedById: ctx.userId },
    });
    await writeAudit(tx, ctx, {
      action: "FORM_OPTION_LIST_REPLACED",
      resource: "forms",
      resourceId: preset.id,
      summary: "Replaced option list " + preset.name,
      before: { count: preset.optionCount },
      after: { count: parsed.options.length },
    });
    return { id: preset.id };
  });
}

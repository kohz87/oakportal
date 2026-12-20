import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { createOptionPresetSchema } from "./option-preset-schemas";
import { normalizePresetKey } from "./normalize-preset-key";
import { parsePresetCsv } from "./parse-preset-csv";
import { toInputJson } from "./to-input-json";

// Creates a list from CSV. A file with any bad row saves nothing. The name must not match another list's key.
export async function createOptionPreset(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  const data = parseOrThrow(createOptionPresetSchema, input);
  await requirePermission(ctx, "forms", "update");
  const parsed = parsePresetCsv(data.csv);
  if (parsed.errors.length > 0) {
    const lines = parsed.errors.slice(0, 20).map((error) => (error.row > 0 ? "Row " + error.row + ": " : "") + error.message);
    throw new ValidationError("The list could not be saved.", { csv: lines });
  }
  const scoped = getScopedDb(ctx);
  const normalizedKey = normalizePresetKey(data.name);
  const duplicate = await scoped.formOptionPreset.findFirst({ where: { normalizedKey }, select: { id: true } });
  if (duplicate) throw new ConflictError("A list with this name already exists.");
  const id = newId();
  return scoped.$transaction(async (tx) => {
    await tx.formOptionPreset.create({
      data: {
        id,
        workspaceId: ctx.workspaceId,
        name: data.name,
        normalizedKey,
        options: toInputJson(parsed.options),
        optionCount: parsed.options.length,
        isProtected: false,
        allowCsvReplace: true,
        createdById: ctx.userId,
        updatedById: ctx.userId,
      },
    });
    await writeAudit(tx, ctx, {
      action: "FORM_OPTION_LIST_CREATED",
      resource: "forms",
      resourceId: id,
      summary: "Created option list " + data.name,
      after: { count: parsed.options.length },
    });
    return { id };
  });
}

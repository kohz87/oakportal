import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { listTemplatesSchema } from "./schemas";
import { escapeLike } from "@/lib/db/escape-like";
import { readPlaceholderKeys } from "@/server/generation/read-placeholder-keys";
import { findWordTemplateStates } from "./find-word-template-states";

// Live templates in the caller's workspace, newest edits first. The HTML body is not returned; wordTemplate marks Oakcloud Word templates and
// wordFileMissing the ones whose Word file is not in storage (they cannot be used yet). A Word template's questions are its custom fields.
export async function listTemplates(ctx: Ctx, input: unknown = {}) {
  const filter = parseOrThrow(listTemplatesSchema, input);
  await requirePermission(ctx, "templates", "read");
  const rows = await getScopedDb(ctx).documentTemplate.findMany({
    where: {
      deletedAt: null,
      ...(filter.category ? { category: filter.category } : {}),
      ...(filter.q ? { name: { contains: escapeLike(filter.q), mode: "insensitive" as const } } : {}),
    },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      name: true,
      description: true,
      category: true,
      pageSize: true,
      version: true,
      isActive: true,
      updatedAt: true,
      placeholders: true,
    },
  });
  const word = await findWordTemplateStates(ctx, rows.map((row) => row.id));
  return rows.map((row) => {
    const state = word.get(row.id);
    return {
      ...row,
      placeholders: state ? [...new Set([...readPlaceholderKeys(row.placeholders), ...state.customTags])] : row.placeholders,
      wordTemplate: state !== undefined,
      wordFileMissing: state !== undefined && !state.fileReady,
      wordFileState: state?.fileState ?? null,
      wordNeeds: state?.needs ?? [],
      // An engagement letter can only be made for an agreement.
      wordNeedsAgreement: state?.needsAgreement ?? false,
    };
  });
}

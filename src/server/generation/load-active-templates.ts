import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { WORD_TEMPLATE_REFUSAL } from "@/lib/templates/word-template-notes";
import { findWordTemplateIds } from "@/server/templates/find-word-template-ids";
import type { PlanTemplate } from "./plan-batch-items";

// The chosen templates in the order given. Any that are deleted or inactive stop the batch, and so does an Oakcloud Word template.
export async function loadActiveTemplates(ctx: Ctx, ids: readonly string[]): Promise<PlanTemplate[]> {
  const rows = await getScopedDb(ctx).documentTemplate.findMany({
    where: { id: { in: [...ids] }, deletedAt: null, isActive: true },
    select: { id: true, name: true, version: true },
  });
  const byId = new Map(rows.map((row) => [row.id, row]));
  const missing = ids.filter((id) => !byId.has(id));
  if (missing.length > 0) {
    throw new ValidationError("Some templates are no longer available. Refresh the page and choose again.", {
      templateIds: ["Not available."],
    });
  }
  const word = await findWordTemplateIds(ctx, ids);
  const first = rows.find((row) => word.has(row.id));
  if (first) throw new ValidationError(WORD_TEMPLATE_REFUSAL, { templateIds: [first.name + ": Word template."] });
  return ids.flatMap((id) => {
    const row = byId.get(id);
    return row ? [row] : [];
  });
}

import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { WORD_TEMPLATE_MISMATCH, WORD_TEMPLATE_REFUSAL } from "@/lib/templates/word-template-notes";
import { wordTemplateNeedsText } from "@/lib/templates/oak-doc/word-template-needs-text";
import { findWordTemplateStates } from "@/server/templates/find-word-template-states";
import type { PlanTemplate } from "./plan-batch-items";

// The chosen templates in the order given. Any that are deleted or inactive stop the batch, and so does an Oakcloud Word template whose Word file is not in storage.
export async function loadActiveTemplates(ctx: Ctx, ids: readonly string[]): Promise<PlanTemplate[]> {
  const rows = await getScopedDb(ctx).documentTemplate.findMany({
    where: { id: { in: [...ids] }, deletedAt: null, isActive: true },
    select: { id: true, name: true, version: true, sharePointRelativeFolderPath: true },
  });
  const byId = new Map(rows.map((row) => [row.id, row]));
  const missing = ids.filter((id) => !byId.has(id));
  if (missing.length > 0) {
    throw new ValidationError("Some templates are no longer available. Refresh the page and choose again.", {
      templateIds: ["Not available."],
    });
  }
  const word = await findWordTemplateStates(ctx, ids);
  const first = rows.find((row) => word.get(row.id)?.fileReady === false);
  if (first) {
    const message = word.get(first.id)?.fileState === "mismatch" ? WORD_TEMPLATE_MISMATCH : WORD_TEMPLATE_REFUSAL;
    throw new ValidationError(message, { templateIds: [first.name + ": " + (word.get(first.id)?.fileState === "mismatch" ? "Word file does not match." : "Word file not imported.")] });
  }
  const needy = rows.find((row) => (word.get(row.id)?.needs.length ?? 0) > 0);
  if (needy) {
    throw new ValidationError(wordTemplateNeedsText(word.get(needy.id)?.needs ?? []), { templateIds: [needy.name + ": " + wordTemplateNeedsText(word.get(needy.id)?.needs ?? [])] });
  }
  return ids.flatMap((id) => {
    const row = byId.get(id);
    return row ? [row] : [];
  });
}

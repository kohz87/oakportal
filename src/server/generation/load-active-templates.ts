import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { wordFileProblem } from "@/lib/templates/word-file-problem";
import { wordFileHint } from "@/lib/templates/word-file-hint";
import { wordTemplateNeedsText } from "@/lib/templates/oak-doc/word-template-needs-text";
import { findWordTemplateStates } from "@/server/templates/find-word-template-states";
import { goneTemplatesText } from "@/lib/templates/gone/gone-templates-text";
import { findGoneTemplates } from "./find-gone-templates";
import type { PlanTemplate } from "./plan-batch-items";

// The chosen templates in the order given. Any that are in the recycle bin or turned off stop the batch, by name, and so does an Oakcloud Word template whose Word file is not in storage.
export async function loadActiveTemplates(ctx: Ctx, ids: readonly string[]): Promise<PlanTemplate[]> {
  const rows = await getScopedDb(ctx).documentTemplate.findMany({
    where: { id: { in: [...ids] }, deletedAt: null, isActive: true },
    select: { id: true, name: true, version: true, sharePointRelativeFolderPath: true },
  });
  const byId = new Map(rows.map((row) => [row.id, row]));
  if (ids.some((id) => !byId.has(id))) {
    const gone = goneTemplatesText(await findGoneTemplates(ctx, ids));
    throw new ValidationError(gone + " Take " + (ids.length - byId.size === 1 ? "it" : "them") + " out of the documents to go on with the rest.", { templateIds: [gone] });
  }
  const word = await findWordTemplateStates(ctx, ids);
  for (const { id, name } of rows) {
    const state = word.get(id)?.fileState ?? "ready";
    if (state !== "ready") throw new ValidationError(wordFileProblem(state)!, { templateIds: [name + ": " + wordFileHint(state)] });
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

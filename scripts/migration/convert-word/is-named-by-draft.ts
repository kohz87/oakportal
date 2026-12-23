import type { Ctx } from "../../../src/lib/ctx/types";
import { isRecord } from "../../../src/lib/db/is-record";
import { getScopedDb } from "../../../src/lib/db/scoped";

// Whether a saved draft of the Generate wizard, anybody's, names this template.
export async function isNamedByDraft(ctx: Ctx, templateId: string): Promise<boolean> {
  const drafts = await getScopedDb(ctx).generationWizardDraft.findMany({ select: { state: true } });
  return drafts.some(({ state }) => isRecord(state) && Array.isArray(state.templateIds) && state.templateIds.includes(templateId));
}

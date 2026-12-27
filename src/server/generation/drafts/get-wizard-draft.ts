import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { GoneTemplate } from "@/lib/templates/gone/gone-templates-text";
import { findGoneTemplates } from "../find-gone-templates";
import { partDraftPicks } from "./part-draft-picks";
import { settleDraftOrigins } from "./settle-draft-origins";
import { wizardStateSchema, type WizardDraftState } from "./schemas";

// One of the person's own drafts, to resume it. The values come back as typed (the person is putting them back into the form
// to carry on); anything shown as a list or preview goes through listWizardDrafts, which masks ID numbers.
// gone: its templates that cannot be used any more, for the page to name; the rest of the draft stands.
export async function getWizardDraft(ctx: Ctx, id: string): Promise<{ id: string; savedAt: string; state: WizardDraftState; gone: GoneTemplate[] }> {
  if (ctx.userId === null) throw new PermissionError("Sign in to open a draft.");
  await requirePermission(ctx, "generation", "read");
  const row = await getScopedDb(ctx).generationWizardDraft.findFirst({ where: { id, userId: ctx.userId } });
  const parsed = row ? wizardStateSchema.safeParse(row.state) : null;
  if (!row || !parsed?.success) throw new NotFoundError("Draft not found.");
  return {
    id: row.id,
    savedAt: row.updatedAt.toISOString(),
    state: { ...(await partDraftPicks(ctx, parsed.data)), companyAnswers: await settleDraftOrigins(ctx, parsed.data.companyAnswers, row.updatedAt) },
    gone: await findGoneTemplates(ctx, parsed.data.templateIds),
  };
}

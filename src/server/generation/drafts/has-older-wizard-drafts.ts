import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { WIZARD_DRAFT_LIST_LIMIT } from "./wizard-draft-limit";

// Whether the signed-in person has more unfinished generations than the list of documents holds (listWizardDrafts), so that the page can say the oldest are left out.
export async function hasOlderWizardDrafts(ctx: Ctx): Promise<boolean> {
  await requirePermission(ctx, "generation", "read");
  return ctx.userId !== null && (await getScopedDb(ctx).generationWizardDraft.count({ where: { userId: ctx.userId } })) > WIZARD_DRAFT_LIST_LIMIT;
}

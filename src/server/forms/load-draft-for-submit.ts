import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";

// The saved draft a submission finishes. Expired or missing drafts cannot be submitted.
export async function loadDraftForSubmit(ctx: Ctx, formId: string, draftId: string) {
  const draft = await getScopedDb(ctx).formDraft.findFirst({
    where: { id: draftId, formId, expiresAt: { gt: new Date() } },
    select: { id: true, createdAt: true, companyId: true, contactLinkId: true },
  });
  if (!draft) throw new NotFoundError("This saved draft has expired or was removed.");
  return draft;
}

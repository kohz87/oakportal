import type { Ctx } from "@/lib/ctx/types";
import { loadDraftUploads, type DraftUpload } from "@/server/forms/public/load-draft-uploads";
import { loadFormDraft, type LoadedDraft } from "@/server/forms/public/load-form-draft";
import { resolveDraftToken } from "@/server/forms/public/resolve-draft-token";

export interface PageDraft {
  token: string | null;
  loaded: LoadedDraft | null;
  expired: boolean;
  storedFiles: DraftUpload[];
}

// The draft named in the query, if any. A token that is unknown, belongs to another form, or has expired reads as expired.
export async function loadPageDraft(ctx: Ctx, formId: string, token: string | null): Promise<PageDraft> {
  if (token === null) return { token: null, loaded: null, expired: false, storedFiles: [] };
  const resolved = await resolveDraftToken(token);
  if (!resolved || resolved.formId !== formId || resolved.workspaceId !== ctx.workspaceId) {
    return { token: null, loaded: null, expired: true, storedFiles: [] };
  }
  const loaded = await loadFormDraft(ctx, resolved.draftId, formId);
  if (loaded === null) return { token: null, loaded: null, expired: true, storedFiles: [] };
  return { token, loaded, expired: false, storedFiles: await loadDraftUploads(ctx, resolved.draftId) };
}

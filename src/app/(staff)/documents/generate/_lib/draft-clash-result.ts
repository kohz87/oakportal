import type { Ctx } from "@/lib/ctx/types";
import { draftWorkflowHref } from "@/lib/links/draft-workflow-href";
import { findMadeFromDraft } from "@/server/generation/drafts/find-made-from-draft";
import { DraftClashError, type DraftClashKind } from "@/server/generation/drafts/draft-clash-error";
import type { ActionFailure } from "../../../_shared/action-result";

/** Why this window may not go on with its draft. madeHref: where the documents are that another window made from it, when there are any. */
export type DraftClash = { kind: DraftClashKind; madeHref: string | null };
export type DraftClashFailure = ActionFailure & { clash: DraftClash };

// What an action answers a window that is behind its draft; null for any other error.
export async function draftClashResult(ctx: Ctx, err: unknown, draftId: string | undefined): Promise<DraftClashFailure | null> {
  if (!(err instanceof DraftClashError)) return null;
  const madeId = err.kind === "gone" && draftId ? await findMadeFromDraft(ctx, draftId) : null;
  return { ok: false, error: err.message, fieldErrors: {}, clash: { kind: err.kind, madeHref: madeId && draftWorkflowHref(madeId) } };
}

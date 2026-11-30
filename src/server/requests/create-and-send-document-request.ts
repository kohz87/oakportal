import type { Ctx } from "@/lib/ctx/types";
import { createDocumentRequest } from "./create-document-request";
import { discardDraftRequest } from "./discard-draft-request";
import { PartialSendError } from "./partial-send-error";
import { sendDocumentRequest } from "./send-document-request";

// Creates a document request and sends it straight away. If sending fails before anything went out, the draft is
// deleted so no orphan draft is left behind; the original error is rethrown.
export async function createAndSendDocumentRequest(ctx: Ctx, input: unknown): Promise<{ id: string; sent: number }> {
  const created = await createDocumentRequest(ctx, input);
  try {
    const sent = await sendDocumentRequest(ctx, created.id);
    return { id: created.id, sent: sent.sent };
  } catch (err) {
    // The request is sent to some recipients, so it must stay; the caller decides how to report it.
    if (err instanceof PartialSendError) throw err;
    await discardDraftRequest(ctx, created.id).catch(() => false);
    throw err;
  }
}

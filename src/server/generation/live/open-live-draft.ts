import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { assertDraftDocument } from "../assert-draft-document";
import { loadLiveDocument } from "../load-live-document";
import { readDraftLive } from "./read-draft-live";

// A draft with live fields, for a signed-in person who may change it. Refuses a finalised document, and one that has no live fields (any more).
export async function openLiveDraft(ctx: Ctx, documentId: string) {
  await requirePermission(ctx, "generation", "update");
  assertPersonWrite(ctx);
  const doc = await loadLiveDocument(ctx, documentId);
  assertDraftDocument(doc);
  const { live } = await readDraftLive(ctx, doc);
  if (!live) throw new ConflictError("This document was changed by someone else. Reload it and edit again.");
  return { doc, live };
}

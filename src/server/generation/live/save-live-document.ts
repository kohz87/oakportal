import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, ValidationError } from "@/lib/errors";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { stampLiveChanges } from "@/lib/live-doc/stamp-live-changes";
import { requirePermission } from "@/lib/permissions/require-permission";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { assertDraftDocument } from "../assert-draft-document";
import { loadLiveDocument } from "../load-live-document";
import { documentRefSchema } from "../schemas";
import { assertLiveIdOwners } from "./assert-live-id-owners";
import { readStoredLive } from "./read-stored-live";
import { writeLiveDocument } from "./write-live-document";

const MAX_JSON = 4_000_000;
const inputSchema = documentRefSchema.extend({ revision: z.number().int().min(0), contentJson: z.unknown(), liveState: z.unknown() });

// Saves what a person changed in a live draft: its text, values and sections. The JSON sent is checked against the stored document, the page
// is worked out here from it (no HTML is ever taken), and who changed which value is written here. Agents are refused.
export async function saveLiveDocument(ctx: Ctx, input: unknown): Promise<{ revision: number; number: number }> {
  const sent = parseOrThrow(inputSchema, input);
  await requirePermission(ctx, "generation", "update");
  assertPersonWrite(ctx);
  const doc = await loadLiveDocument(ctx, sent.documentId);
  assertDraftDocument(doc);
  const before = readStoredLive(doc);
  if (!before) throw new ConflictError("This document was changed by someone else. Reload it and edit again.");
  if (doc.revision !== sent.revision) throw new ConflictError("This document was changed by someone else. Reload it and edit again.");
  if (JSON.stringify([sent.contentJson, sent.liveState]).length > MAX_JSON) throw new ValidationError("This document is too long to save.");
  const checked = checkLiveJson(sent, before);
  await assertLiveIdOwners(ctx, { before, after: checked, companyId: doc.companyId });
  if (isBlankHtml(renderLiveHtml(checked))) throw new ValidationError("The document cannot be empty.");
  const after = stampLiveChanges(before, checked, { at: new Date().toISOString(), byId: ctx.userId });
  return writeLiveDocument(ctx, { doc, before, after, reason: "saved" });
}

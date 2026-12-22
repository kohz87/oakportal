import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import { dropOtherYearFees } from "@/lib/live-doc/drop-other-year-fees";
import { findLiveChangeProblem } from "@/lib/live-doc/find-live-change-problem";
import { maskTypedIds } from "@/lib/live-doc/mask-typed-ids";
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
import { loadNewPeople } from "./load-new-people";
import { loadTypedIds } from "./load-typed-ids";
import { readStoredLive } from "./read-stored-live";
import { writeLiveDocument } from "./write-live-document";

const MAX_JSON = 4_000_000;
const inputSchema = documentRefSchema.extend({ revision: z.number().int().min(0), contentJson: z.unknown(), liveState: z.unknown() });

// Saves what a person changed in a live draft: its text, values and sections. The JSON sent is checked against the stored document, the page
// is worked out here from it (no HTML is ever taken), people added to it are read from the records, and who changed which value is written here. An ID number somebody typed is masked
// before it is stored. Agents are refused.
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
  const checked = checkLiveJson(sent);
  const problem = findLiveChangeProblem(before, checked, await loadNewPeople(ctx, { before, after: checked, companyId: doc.companyId }));
  if (problem) throw new ValidationError(problem);
  const known = await loadTypedIds(getScopedDb(ctx), doc.id);
  await assertLiveIdOwners(ctx, { before, after: checked, companyId: doc.companyId, typedIds: known });
  // The editor blanks these itself; a page that did not must not print one year's fees under another.
  const fees = checked.state.fields["company.directorsFees"];
  if (fees?.value && fees.value === before.state.fields["company.directorsFees"]?.value && dropOtherYearFees(before, checked) !== checked) {
    throw new ValidationError("The directors' fees here are for another financial year. Type the fees for this year, or leave them blank.");
  }
  if (isBlankHtml(renderLiveHtml(checked))) throw new ValidationError("The document cannot be empty.");
  const { live: masked, typedIds } = maskTypedIds(checked, known, newId);
  const after = stampLiveChanges(before, masked, { at: new Date().toISOString(), byId: ctx.userId });
  return writeLiveDocument(ctx, { doc, before, after, typedIds, reason: "saved" });
}

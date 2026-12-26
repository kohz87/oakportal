import { z } from "zod";
import { SCOPE_CHANGED } from "@/lib/audit/scope-changed";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { mayTakeScope } from "@/lib/templates/word-section/may-take-scope";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadScopeWordings } from "@/server/generation/agreement/load-scope-wordings";
import { requireVersionUnchanged } from "@/server/templates/require-version-unchanged";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { assertAgreementDraft } from "./assert-agreement-draft";
import { putScopeCopy } from "./put-scope-copy";
import { readPlaceholders } from "./read-placeholders";

const inputSchema = z.object({ agreementId: z.string().min(1).max(64), itemId: z.string().min(1).max(64), seenVersion: z.number().int() });

// Puts the wording Setup has now on one service of an agreement, because a person said so, when the agreed one cannot print; never otherwise. seenVersion: the version they were shown.
// On a draft whose letter is in no envelope, or on an agreement in effect when nothing of the agreed wording is left here (mayTakeScope); there only new documents print it. The audit
// keeps the copy as it was, with the Word file it names, for returnToAgreedScope.
export async function takeCurrentScope(ctx: Ctx, input: unknown): Promise<{ service: string }> {
  const data = parseOrThrow(inputSchema, input);
  await requirePermission(ctx, "billing", "update");
  assertPersonWrite(ctx);
  const db = getScopedDb(ctx);
  const agreement = await db.serviceAgreement.findFirst({ where: { id: data.agreementId }, select: { id: true, status: true, generatedDocumentId: true } });
  const item = agreement && (await db.serviceAgreementItem.findFirst({ where: { id: data.itemId, agreementId: agreement.id } }));
  if (!agreement || !item) throw new NotFoundError("Agreement not found.");
  if (agreement.status !== "EFFECTIVE") assertAgreementDraft(agreement);
  const service = item.variantNameSnapshot;
  const wording = (await loadScopeWordings(ctx, [item])).get(item.id);
  if (!wording || !("problem" in wording)) throw new ValidationError("The scope of work for " + service + " can be printed as it was agreed.");
  if (wording.tryAgain) throw new ConflictError("The scope of work for " + service + " can't be replaced now. " + wording.problem);
  if (!mayTakeScope(agreement.status, wording.isLost)) throw new ConflictError("This agreement is in effect and its agreed scope of work for " + service + " is still kept in Oakportal, so it can't be replaced.");
  const { offer } = wording;
  if (!offer) throw new ValidationError("Setup has no wording for " + service + " that can be printed.");
  requireVersionUnchanged(data.seenVersion, offer.version, "scope of work");
  await putScopeCopy(ctx, {
    agreement,
    item,
    copy: { partialVersion: offer.version, partialContentSnapshot: offer.content, partialPlaceholdersSnapshot: readPlaceholders(offer.placeholders) },
    audit: { action: SCOPE_CHANGED, summary: "Took the current scope of work for " + service + ", because the agreed one " + (agreement.status === "EFFECTIVE" ? "isn't kept here any more" : "cannot be printed") },
  });
  return { service };
}

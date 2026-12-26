import { z } from "zod";
import { SCOPE_RETURNED } from "@/lib/audit/scope-returned";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadScopeWordings } from "@/server/generation/agreement/load-scope-wordings";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { findTakenScopes } from "./find-taken-scopes";
import { putScopeCopy } from "./put-scope-copy";

const inputSchema = z.object({ agreementId: z.string().min(1).max(64), itemId: z.string().min(1).max(64) });

// Undoes "Use this wording" on one service once its agreed wording can be printed again: the copy the audit kept goes back on it, as it was.
export async function returnToAgreedScope(ctx: Ctx, input: unknown): Promise<{ service: string }> {
  const data = parseOrThrow(inputSchema, input);
  await requirePermission(ctx, "billing", "update");
  assertPersonWrite(ctx);
  const db = getScopedDb(ctx);
  const agreement = await db.serviceAgreement.findFirst({ where: { id: data.agreementId }, select: { id: true, status: true, generatedDocumentId: true } });
  const item = agreement && (await db.serviceAgreementItem.findFirst({ where: { id: data.itemId, agreementId: agreement.id } }));
  if (!agreement || !item) throw new NotFoundError("Agreement not found.");
  const service = item.variantNameSnapshot;
  const agreed = (await findTakenScopes(ctx, agreement, [item])).get(item.id)?.agreed;
  if (!agreed) throw new ValidationError("The scope of work for " + service + " has no earlier wording to go back to.");
  const wording = (await loadScopeWordings(ctx, [{ ...agreed, id: item.id, createdAt: item.createdAt }])).get(item.id)!;
  if ("problem" in wording) throw new ValidationError("The agreed scope of work for " + service + " still can't be printed. " + wording.problem);
  await putScopeCopy(ctx, { agreement, item, copy: { ...agreed, partialPlaceholdersSnapshot: agreed.partialPlaceholdersSnapshot ?? [] }, audit: { action: SCOPE_RETURNED, summary: "Went back to the agreed scope of work for " + service } });
  return { service };
}

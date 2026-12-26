import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadScopeWordings } from "@/server/generation/agreement/load-scope-wordings";
import { findTakenScopes } from "./find-taken-scopes";
import { liveAgreementEnvelopeWhere } from "./live-agreement-envelope-where";

export type ReturnedScope = { itemId: string; service: string; takenVersion: number; takenAt: Date };

// The services of an agreement that print wording from Setup in the place of an agreed one that can be printed again (its Word file is back). None while the letter of a draft is in an
// envelope: nothing may change then.
export async function listReturnedScopes(ctx: Ctx, agreementId: string): Promise<ReturnedScope[]> {
  await requirePermission(ctx, "billing", "read");
  const db = getScopedDb(ctx);
  const agreement = await db.serviceAgreement.findFirst({ where: { id: agreementId }, select: { id: true, status: true, generatedDocumentId: true } });
  if (!agreement) return [];
  const items = await db.serviceAgreementItem.findMany({ where: { agreementId }, orderBy: [{ displayOrder: "asc" }, { id: "asc" }], select: { id: true, sowPartialId: true, partialVersion: true, variantNameSnapshot: true, createdAt: true } });
  const taken = await findTakenScopes(ctx, agreement, items);
  if (taken.size === 0) return [];
  if (agreement.status === "DRAFT" && (await db.esigningEnvelopeDocument.count({ where: { generatedDocumentId: agreement.generatedDocumentId, envelope: liveAgreementEnvelopeWhere() } })) > 0) return [];
  const changed = items.flatMap((item) => taken.get(item.id) ? [{ item, ...taken.get(item.id)! }] : []);
  const wordings = await loadScopeWordings(ctx, changed.map(({ item, agreed }) => ({ ...agreed, id: item.id, createdAt: item.createdAt })));
  return changed.flatMap(({ item, takenVersion, takenAt }) => ("content" in wordings.get(item.id)! ? [{ itemId: item.id, service: item.variantNameSnapshot, takenVersion, takenAt }] : []));
}

import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import type { OakDocAgreement } from "@/lib/templates/oak-doc/oak-doc-agreement-types";
import { loadAgreementRow } from "@/server/agreements/load-agreement-row";
import { agreementFeeText } from "./agreement-fee-text";
import { wordPartialScopeError } from "./word-partial-scope-error";
import { agreementServiceHtml } from "./agreement-service-html";

// The agreement an engagement letter (a generated document) was drafted for: the companies it covers, and each service with its
// scope-of-work wording and fees, in the order drafted. A company is known by its company id. Undefined when the document has no agreement.
export async function loadOakDocAgreement(ctx: Ctx, documentId: string): Promise<OakDocAgreement | undefined> {
  const link = await getScopedDb(ctx).serviceAgreement.findFirst({ where: { generatedDocumentId: documentId }, select: { id: true } });
  const row = link ? await loadAgreementRow(ctx, link.id) : null;
  if (!row) return undefined;
  // A scope of work kept as a Word partial cannot be written into the letter yet: refuse it (the agreement's saved copy of the wording is
  // checked when its HTML is made; the catalogue partial is checked here, for a stub saved from it) rather than print its placeholder text.
  const partialIds = [...new Set(row.items.map((item) => item.sowPartialId))];
  const partials = partialIds.length ? await getScopedDb(ctx).templatePartial.findMany({ where: { id: { in: partialIds } }, select: { id: true, contentJson: true } }) : [];
  for (const item of row.items) {
    if (isOakDocTemplate(partials.find((partial) => partial.id === item.sowPartialId)?.contentJson)) {
      throw wordPartialScopeError(item.variantNameSnapshot);
    }
  }
  const nameOf = new Map(row.entities.map((entity) => [entity.companyId, entity.nameSnapshot]));
  return {
    entities: row.entities.map((entity) => ({ id: entity.companyId, name: entity.nameSnapshot, uen: entity.uenSnapshot })),
    services: row.items.map((item) => ({
      id: item.id,
      name: item.variantNameSnapshot,
      html: agreementServiceHtml(item, item.entityLinks.map((entityLink) => nameOf.get(entityLink.agreementEntity.companyId) ?? "").filter((name) => name !== "")),
      fees: item.feeLines.map((fee) => ({
        entityId: fee.agreementEntity.companyId,
        description: fee.description,
        amountText: agreementFeeText(fee, false),
        wholeAmountText: agreementFeeText(fee, true),
      })),
    })),
  };
}

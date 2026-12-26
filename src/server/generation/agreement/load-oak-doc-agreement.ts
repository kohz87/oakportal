import type { Ctx } from "@/lib/ctx/types";
import type { OakDocAgreement } from "@/lib/templates/oak-doc/oak-doc-agreement-types";
import { loadAgreementRow, type AgreementRowItem } from "@/server/agreements/load-agreement-row";
import { findAgreementId, type AgreementOf } from "./find-agreement-id";
import { agreementFeeText } from "./agreement-fee-text";
import { agreementServiceHtml } from "./agreement-service-html";
import { loadScopeDocs } from "./load-scope-docs";
import { loadScopeWordings } from "./load-scope-wordings";
import { scopeStandInHtml } from "./scope-stand-in-html";
import { scopeWordingError } from "./scope-wording-error";

// The agreement a document is made for, as an engagement letter or by choice (findAgreementId): the companies it covers, and each service with its
// scope-of-work wording and fees, in the order drafted. A company is known by its company id. Undefined when the document has no agreement.
// needsScopes: the document prints the scopes of work, so it is refused when one cannot print. One that prints only fees or companies gets a stand-in for it. "if printed": only the filled
// Word file shows whether it prints them, so it gets the stand-in, and the refusal (scopeRefusal) for fillOakDoc.
export async function loadOakDocAgreement(ctx: Ctx, of: AgreementOf, needsScopes: boolean | "if printed"): Promise<OakDocAgreement | undefined> {
  const id = await findAgreementId(ctx, of);
  const row = id ? await loadAgreementRow(ctx, id) : null;
  if (!row) return undefined;
  const wordings = await loadScopeWordings(ctx, row.items);
  const docs = await loadScopeDocs(ctx, row.items);
  const refusal = needsScopes ? scopeWordingError(row.items.map((item) => ({ name: item.variantNameSnapshot, wording: wordings.get(item.id) })), row.status) : null;
  if (refusal && needsScopes === true) throw refusal;
  const nameOf = new Map(row.entities.map((entity) => [entity.companyId, entity.nameSnapshot]));
  const scopeHtml = (item: AgreementRowItem) => {
    const wording = wordings.get(item.id);
    if (!wording || "problem" in wording) return scopeStandInHtml(item.variantNameSnapshot);
    return agreementServiceHtml({ content: wording.content, contentJson: wording.contentJson ?? docs.get(item.id) }, item, item.entityLinks.map((entityLink) => nameOf.get(entityLink.agreementEntity.companyId) ?? "").filter((name) => name !== ""));
  };
  return {
    ...(refusal ? { scopeRefusal: refusal.message } : {}),
    entities: row.entities.map((entity) => ({ id: entity.companyId, name: entity.nameSnapshot, uen: entity.uenSnapshot })),
    services: row.items.map((item) => ({
      id: item.id,
      name: item.variantNameSnapshot,
      html: scopeHtml(item),
      fees: item.feeLines.map((fee) => ({
        entityId: fee.agreementEntity.companyId,
        description: fee.description,
        amountText: agreementFeeText(fee, false),
        wholeAmountText: agreementFeeText(fee, true),
      })),
    })),
  };
}

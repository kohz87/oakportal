import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { dateText } from "@/lib/labels/date-text";
import { EFFECTIVE_DATE_KEY } from "@/lib/templates/agreement/is-signing-words";
import type { EffectiveDateSources } from "@/lib/templates/agreement/say-effective-date";
import { isoFromText } from "@/lib/templates/oak-doc/iso-from-text";
import { readOwnValues } from "../read-own-values";
import { agreementDateTexts } from "./agreement-date-texts";
import { readItemAgreement } from "./read-item-agreement";

export type DocumentEffectiveDate = EffectiveDateSources & { agreementId: string; agreementStatus: string };

// What can give each of these documents its effective date today, by document: the agreement whose letter it is, else the one chosen for it, and what was typed for it before it was made. Nothing for a document made for no
// agreement. The letter's batch holds a copy of its agreement's date, which nobody typed. Four questions to the database at most, however many documents there are.
export async function loadEffectiveDates(ctx: Ctx, documentIds: readonly string[]): Promise<Map<string, DocumentEffectiveDate>> {
  if (documentIds.length === 0) return new Map();
  const db = getScopedDb(ctx);
  const ids = [...documentIds];
  const select = { id: true, status: true, generatedDocumentId: true, effectiveDate: true, activatedAt: true } as const;
  const [letters, items] = await Promise.all([
    db.serviceAgreement.findMany({ where: { generatedDocumentId: { in: ids } }, select }),
    db.documentGenerationBatchItem.findMany({ where: { generatedDocumentId: { in: ids } }, orderBy: { createdAt: "desc" }, select: { generatedDocumentId: true, batchId: true, configuration: true } }),
  ]);
  const wanted = ids.flatMap((id) => {
    const letter = letters.find((row) => row.generatedDocumentId === id);
    const item = items.find((row) => row.generatedDocumentId === id);
    const agreementId = letter?.id ?? readItemAgreement(item?.configuration);
    return agreementId ? [{ id, agreementId, item, isLetter: letter !== undefined }] : [];
  });
  const chosen = wanted.filter((one) => !one.isLetter);
  const [others, batches] = chosen.length === 0 ? [[], []] : await Promise.all([
    db.serviceAgreement.findMany({ where: { id: { in: chosen.map((one) => one.agreementId) } }, select }),
    db.documentGenerationBatch.findMany({ where: { id: { in: chosen.map((one) => one.item!.batchId) } }, select: { id: true, masterFieldValues: true } }),
  ]);
  const agreements = new Map([...letters, ...others].map((row) => [row.id, row]));
  return new Map(wanted.flatMap(({ id, agreementId, item, isLetter }): [string, DocumentEffectiveDate][] => {
    const agreement = agreements.get(agreementId);
    if (!agreement) return [];
    const shared = isLetter ? {} : ((batches.find((row) => row.id === item!.batchId)?.masterFieldValues ?? {}) as Record<string, string>);
    const typed = { ...shared, ...readOwnValues(item?.configuration) }[EFFECTIVE_DATE_KEY] ?? "";
    const day = isoFromText(typed);
    return [[id, { ...agreementDateTexts(agreement), typed: day ? dateText(day) : typed, agreementId, agreementStatus: agreement.status }]];
  }));
}

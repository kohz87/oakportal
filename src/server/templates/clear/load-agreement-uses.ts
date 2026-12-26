import { Prisma } from "@/generated/prisma/client";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { loadAgreementScopes } from "./load-agreement-scopes";
import { readItemAgreement } from "@/server/generation/agreement/read-item-agreement";

export type AgreementUses = {
  /** How many service agreements have a letter or a document made from each template, by template. */
  templates: Map<string, number>;
  /** The sections that are the scope of work in an agreement, or that its copy of one names (loadAgreementScopes). */
  scopes: Set<string>;
};

// What the service agreements use, whatever their status: ended, cancelled and unfinished ones too.
export async function loadAgreementUses(tx: Pick<ScopedTx, "serviceAgreement" | "serviceAgreementItem" | "auditLog" | "generatedDocument" | "documentGenerationBatchItem">): Promise<AgreementUses> {
  const [agreements, scopes, chosen] = await Promise.all([
    tx.serviceAgreement.findMany({ select: { id: true, generatedDocumentId: true } }),
    loadAgreementScopes(tx),
    tx.documentGenerationBatchItem.findMany({ where: { configuration: { path: ["agreementId"], not: Prisma.AnyNull } }, select: { templateId: true, configuration: true } }),
  ]);
  const letters = await tx.generatedDocument.findMany({ where: { id: { in: agreements.flatMap((one) => [one.generatedDocumentId]) } }, select: { id: true, templateId: true } });
  const uses = new Map<string, Set<string>>();
  const add = (templateId: string | null | undefined, agreementId: string | null) => {
    if (templateId && agreementId) uses.set(templateId, (uses.get(templateId) ?? new Set()).add(agreementId));
  };
  for (const one of agreements) add(letters.find((letter) => letter.id === one.generatedDocumentId)?.templateId, one.id);
  for (const item of chosen) add(item.templateId, readItemAgreement(item.configuration));
  return { templates: new Map([...uses].map(([id, set]) => [id, set.size])), scopes };
}

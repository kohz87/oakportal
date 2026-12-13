import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The company of each vault or generated document in an envelope, keyed by envelope document id. Documents without a company are left out.
export async function loadDocumentCompanies(ctx: Ctx, envelopeId: string): Promise<Map<string, string>> {
  const scoped = getScopedDb(ctx);
  const rows = await scoped.esigningEnvelopeDocument.findMany({
    where: { envelopeId },
    select: { id: true, vaultDocumentId: true, generatedDocumentId: true },
  });
  const vaultIds = rows.flatMap((row) => (row.vaultDocumentId ? [row.vaultDocumentId] : []));
  const generatedIds = rows.flatMap((row) => (row.generatedDocumentId ? [row.generatedDocumentId] : []));
  const vaults = vaultIds.length
    ? await scoped.document.findMany({ where: { id: { in: vaultIds } }, select: { id: true, companyId: true } })
    : [];
  const generated = generatedIds.length
    ? await scoped.generatedDocument.findMany({ where: { id: { in: generatedIds } }, select: { id: true, companyId: true } })
    : [];
  const vaultCompany = new Map(vaults.map((doc) => [doc.id, doc.companyId]));
  const generatedCompany = new Map(generated.map((doc) => [doc.id, doc.companyId]));

  const companies = new Map<string, string>();
  for (const row of rows) {
    const companyId =
      (row.vaultDocumentId ? vaultCompany.get(row.vaultDocumentId) : null) ??
      (row.generatedDocumentId ? generatedCompany.get(row.generatedDocumentId) : null) ??
      null;
    if (companyId) companies.set(row.id, companyId);
  }
  return companies;
}

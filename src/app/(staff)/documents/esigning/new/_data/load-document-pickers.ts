
import type { Ctx } from "@/lib/ctx/types";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { formatDate } from "@/lib/time/format";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { listVaultCompanyOptions } from "@/server/vault/list-vault-company-options";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import type { DocumentPickers } from "../_lib/picker-types";

// The documents and companies the step 1 pickers offer. Each list is capped by its own service.
// Generated documents come with the company name only, so they are matched to a company by name.
export async function loadDocumentPickers(ctx: Ctx): Promise<DocumentPickers> {
  const [companies, vault, generated] = await Promise.all([
    listVaultCompanyOptions(ctx),
    listVaultDocuments(ctx, { limit: 500 }),
    listGeneratedDocuments(ctx, {}),
  ]);
  const idByName = new Map(companies.map((company) => [company.name, company.id]));
  return {
    companies: companies.map((company) => ({ id: company.id, name: company.name })),
    vault: vault.rows.map((row) => ({
      id: row.id,
      name: row.fileName,
      companyId: row.companyId,
      companyName: row.companyName,
      detail: humanizeEnum(row.category) + " · " + formatDate(row.createdAt),
    })),
    generated: generated.map((row) => ({
      id: row.id,
      name: row.title,
      companyId: row.companyName ? (idByName.get(row.companyName) ?? null) : null,
      companyName: row.companyName || null,
      detail: humanizeEnum(row.status),
    })),
  };
}

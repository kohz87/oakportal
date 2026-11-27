import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui";
import { DocumentCategory } from "@/generated/prisma/enums";
import { requireCtx } from "@/lib/auth/require-ctx";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { listFinancialModelOptions } from "@/server/vault/financial/list-financial-model-options";
import { listVaultCompanyOptions } from "@/server/vault/list-vault-company-options";
import { VaultUploadPanel } from "./_components/VaultUploadPanel";

export const metadata: Metadata = { title: "Upload to the vault · Oakportal" };

// Upload files for the vault. Each file is sent on its own, and each row shows its own state.
export default async function Page() {
  const ctx = await requireCtx();
  const [companies, models] = await Promise.all([listVaultCompanyOptions(ctx), listFinancialModelOptions(ctx)]);
  return (
    <>
      <PageHead
        breadcrumb={<Link href="/documents/vault">Document vault</Link>}
        title="Upload for processing"
        subtitle="Invoices, receipts, bank statements, BizFiles and contracts"
      />
      <VaultUploadPanel
        companies={companies.map((company) => ({ id: company.id, name: company.name }))}
        categories={Object.values(DocumentCategory).map((value) => ({ value, label: humanizeEnum(value) }))}
        models={models}
      />
    </>
  );
}

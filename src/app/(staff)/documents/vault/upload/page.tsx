import type { Metadata } from "next";
import Link from "next/link";
import { Card, PageHead } from "@/components/ui";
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
      <div className="row">
        <section className="card grow">
          <VaultUploadPanel
            companies={companies.map((company) => ({ id: company.id, name: company.name }))}
            categories={Object.values(DocumentCategory).map((value) => ({ value, label: humanizeEnum(value) }))}
            models={models}
          />
        </section>
        <aside className="side-col">
          <Card title="What happens next" subtitle="Checked as each file arrives">
            <ul className="mut stack vault-steps">
              <li>The real file type is checked from its contents.</li>
              <li>Copies of a file already in the vault are flagged for a decision.</li>
              <li>PDF pages and their text are read so you can search inside.</li>
              <li>With AI on, invoices and receipts are read for you to check and approve. Nothing is approved by itself.</li>
              <li>Choose Upload without AI to keep the file only and enter any details by hand.</li>
            </ul>
          </Card>
        </aside>
      </div>
    </>
  );
}

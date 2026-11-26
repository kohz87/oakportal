import type { Metadata } from "next";
import Link from "next/link";
import { Card, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listVaultCompanyOptions } from "@/server/vault/list-vault-company-options";
import { BizfileUploadForm } from "./_components/BizfileUploadForm";

export const metadata: Metadata = { title: "Upload BizFile · Oakportal" };

// BizFile upload. The file goes to the vault, AI reads the business profile, and every change waits in the intake inbox.
export default async function Page() {
  const ctx = await requireCtx();
  const companies = await listVaultCompanyOptions(ctx);
  return (
    <>
      <PageHead
        breadcrumb={<Link href="/companies">Companies</Link>}
        title="Upload BizFile"
        subtitle="AI reads the business profile; you review every change in the intake inbox before it is saved"
      />
      <div className="row">
        <section className="card grow co-top">
          <BizfileUploadForm companies={companies.map((company) => ({ id: company.id, name: company.name }))} />
        </section>
        <aside className="side-col">
          <Card title="What happens next" subtitle="Nothing on the company changes until you accept and apply">
            <ul className="mut stack">
              <li>The file is stored in the vault as a BizFile of the company.</li>
              <li>The text is read and the profile values that differ are listed in the intake inbox.</li>
              <li>Each change is accepted or rejected on its own before it is saved.</li>
            </ul>
          </Card>
        </aside>
      </div>
    </>
  );
}

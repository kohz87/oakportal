import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listVaultCompanyOptions } from "@/server/vault/list-vault-company-options";
import { BizfileUploadScreen } from "./_components/BizfileUploadScreen";

export const metadata: Metadata = { title: "Upload BizFile · Oakportal" };

// BizFile upload. Choosing a file uploads it for the company picked in the settings card (a file chosen first waits for the company). The file goes to the vault, AI reads the business profile, and every change waits in the intake inbox.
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
      <BizfileUploadScreen companies={companies.map((company) => ({ id: company.id, name: company.name }))} />
    </>
  );
}

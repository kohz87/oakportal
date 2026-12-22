import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { readCompanyScope } from "../../_shared/read-company-scope";
import { loadCompanyChoices } from "../../_shared/load-company-choices";
import { BizfileUploadScreen } from "./_components/BizfileUploadScreen";

export const metadata: Metadata = { title: "Upload BizFile · Oakportal" };

// BizFile upload. Choosing a file uploads it for the top-bar company; with none chosen there, the settings card asks for the company (a file chosen first waits for it). The file goes to the vault, AI reads the business profile, and every change waits in the intake inbox.
export default async function Page({ searchParams }: { searchParams?: Promise<{ for?: string }> }) {
  const ctx = await requireCtx();
  const startWithNew = (await searchParams)?.for === "new";
  const canCreateCompany = await hasPermission(ctx, "companies", "create");
  const scopeId = await readCompanyScope(ctx);
  const canChooseModel = await hasPermission(ctx, "connectors", "update");
  const companies = (await loadCompanyChoices(ctx, [scopeId])) ?? [];
  const chosenId = companies.some((company) => company.value === scopeId) ? (scopeId ?? null) : null;
  return (
    <>
      <PageHead
        back="/companies"
        breadcrumb={<Link href="/companies">Companies</Link>}
        title="Upload BizFile"
        subtitle="The business profile is read for you; you review every change in the intake inbox before it is saved"
      />
      {/* Keyed on the company, so a change in the top bar never leaves the form holding the earlier one. */}
      <BizfileUploadScreen key={(chosenId ?? "none") + (startWithNew ? "-new" : "")} canChooseModel={canChooseModel} canCreateCompany={canCreateCompany} startWithNew={startWithNew} companies={companies.map((company) => ({ id: company.value, name: company.label }))}
        scopeCompanyId={chosenId}
      />
    </>
  );
}

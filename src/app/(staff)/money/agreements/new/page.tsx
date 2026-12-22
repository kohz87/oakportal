import type { Metadata } from "next";
import Link from "next/link";
import { ClipName, EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { firstParam } from "@/lib/url/first-param";
import { listAgreementFormOptions } from "@/server/agreements/list-agreement-form-options";
import { NewAgreementForm } from "@/app/(staff)/companies/[id]/_components/NewAgreementForm";
import { loadCompanyChoices } from "../../../_shared/load-company-choices";
import { readCompanyScope } from "../../../_shared/read-company-scope";
import { AgreementCompanyPicker } from "../_components/AgreementCompanyPicker";

export const metadata: Metadata = { title: "New agreement · Oakportal" };

// Starts a service agreement from Money: choose the client, then fill in the same form the company page uses.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const ctx = await requireCtx();
  if (!(await hasPermission(ctx, "billing", "create"))) {
    return <EmptyState title="You cannot start agreements" description="Ask an administrator for billing access." />;
  }
  const wanted = firstParam(params.companyId)?.trim() || (await readCompanyScope(ctx));
  const choices = await loadCompanyChoices(ctx, [wanted]);
  if (choices === null) return <EmptyState title="You cannot see companies" description="Ask an administrator for company access." />;
  const company = wanted ? choices.find((choice) => choice.value === wanted) : undefined;
  const options = company ? await listAgreementFormOptions(ctx, company.value) : null;
  return (
    <>
      <PageHead
        back="/money/agreements"
        breadcrumb={<Link href="/money/agreements">Agreements</Link>}
        title="New agreement"
        subtitle={company ? <>For <ClipName name={company.label} /></> : "Choose the client the agreement is for"}
      />
      <section className="card stack">
        <AgreementCompanyPicker options={choices} companyId={company?.value} />
        {wanted && !company ? <p className="form-error" role="alert">That client was not found. Choose another.</p> : null}
      </section>
      {company && options ? (
        <section className="card">
          <NewAgreementForm key={company.value} companyId={company.value} options={options} />
        </section>
      ) : null}
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { getCompany } from "@/server/companies/get-company";
import { getFirstFinancialYear } from "@/server/companies/get-first-financial-year";
import { CompanyEditForm } from "../../_components/CompanyEditForm";
import { updateCompanyAction } from "../../actions/update-company-action";
import { companyEditDefaults } from "../../_lib/company-edit-defaults";

export const metadata: Metadata = { title: "Edit company · Oakportal" };

type PageProps = { params: Promise<{ id: string }> };

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  const ctx = await requireCtx();
  const loaded = await getCompany(ctx, { companyId: id }).catch((err: unknown) => {
    if (err instanceof NotFoundError) notFound();
    throw err;
  });
  const company = loaded.company;
  const href = `/companies/${company.id}`;
  const firstFyeYear = await getFirstFinancialYear(ctx, { companyId: company.id });
  return (
    <>
      <PageHead
        back={href}
        breadcrumb={
          <>
            <Link href="/companies">Companies</Link>
            {" / "}
            <Link href={href}>{company.name}</Link>
          </>
        }
        title="Edit company"
        clientName={company.name}
        subtitle={`${company.name} · changes are saved to the audit log`}
      />
      <CompanyEditForm
        action={updateCompanyAction}
        companyId={company.id}
        defaults={companyEditDefaults(company, {
          registeredAddress: loaded.addresses.find((a) => a.addressType === "REGISTERED_OFFICE" && a.isCurrent),
          firstFyeYear,
        })}
        cancelHref={href}
      />
    </>
  );
}

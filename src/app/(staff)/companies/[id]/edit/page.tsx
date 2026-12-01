import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { NotFoundError } from "@/lib/errors";
import { getCompany } from "@/server/companies/get-company";
import { CompanyForm } from "../../_components/CompanyForm";
import { updateCompanyAction } from "../../actions/update-company-action";
import { buildOwnerOptions } from "../../_lib/build-owner-options";
import { companyFormDefaults } from "../../_lib/company-form-defaults";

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
  const ownerOptions = buildOwnerOptions(await listWorkspaceMembers(ctx), ctx.userId);
  return (
    <>
      <PageHead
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
      <CompanyForm
        action={updateCompanyAction}
        companyId={company.id}
        defaults={companyFormDefaults(company, {
          registeredAddress: loaded.addresses.find((a) => a.addressType === "REGISTERED_OFFICE" && a.isCurrent),
          paidUpLine: loaded.shareCapital.find((line) => line.isPaidUp && !line.isTreasury),
        })}
        ownerOptions={ownerOptions}
        cancelHref={href}
        submitLabel="Save changes"
      />
    </>
  );
}

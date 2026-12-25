import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { CompanyForm } from "../_components/CompanyForm";
import { createCompanyAction } from "../actions/create-company-action";
import { buildOwnerOptions } from "../_lib/build-owner-options";
import { BLANK_EXTRA_DEFAULTS } from "../_lib/company-form-defaults";
import type { CompanyFormDefaults } from "../_lib/company-types";

export const metadata: Metadata = { title: "Add company · Oakportal" };

export default async function Page() {
  const ctx = await requireCtx();
  const defaults: CompanyFormDefaults = {
    uen: "",
    name: "",
    entityType: "PRIVATE_LIMITED",
    status: "LIVE",
    incorporationDate: "",
    primarySsicCode: "",
    primarySsicDescription: "",
    // Nobody has said it yet: a year end that was only filled in would build deadlines from it.
    fye: "",
    ownerUserId: ctx.userId ?? "",
    ...BLANK_EXTRA_DEFAULTS,
  };
  const ownerOptions = buildOwnerOptions(await listWorkspaceMembers(ctx), ctx.userId);
  return (
    <>
      <PageHead
        back="/companies"
        breadcrumb={<Link href="/companies">Companies</Link>}
        title="Add company"
        subtitle="Fill in the profile, or start from a BizFile and review what is read."
        actions={
          <ButtonLink href="/companies/bizfile?for=new" icon="upload">
            From BizFile
          </ButtonLink>
        }
      />
      <CompanyForm
        action={createCompanyAction}
        defaults={defaults}
        ownerOptions={ownerOptions}
        cancelHref="/companies"
        submitLabel="Create company"
        withParties
      />
    </>
  );
}

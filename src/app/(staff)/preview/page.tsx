import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { firstParam } from "@/lib/url/first-param";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { readCompanyScope } from "../_shared/read-company-scope";
import { ClientLinkPhone } from "./_components/ClientLinkPhone";
import { PreviewCompanySearch } from "./_components/PreviewCompanySearch";
import { loadClientLinkGreeting } from "./_lib/load-client-link-greeting";
import { loadClientLinkItems } from "./_lib/load-client-link-items";
import { loadPreviewCompany } from "./_lib/load-preview-company";

export const metadata: Metadata = { title: "Preview a client link · Oakportal" };

// A staff-side preview of the page a client opens from a secure link: what is left to sign and upload for one company.
// It only reads. Each card opens the single-item preview (envelope or document request).
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireCtx();
  const picked = firstParam((await searchParams).company);
  const target = picked ?? (await readCompanyScope(ctx));
  const company = await loadPreviewCompany(ctx, target);
  const [firm, items] = await Promise.all([
    getWorkspaceFirm(ctx.workspaceId),
    company ? loadClientLinkItems(ctx, company.id) : Promise.resolve([]),
  ]);
  const greetingName = await loadClientLinkGreeting(ctx, items[0]);
  return (
    <>
      <PageHead
        back="/companies"
        breadcrumb="Client view"
        title="Preview a client link"
        subtitle="What a client sees from their secure link; no account needed"
      />
      <PreviewCompanySearch />
      {company ? (
        <ClientLinkPhone firmName={firm.name} greetingName={greetingName} companyName={shortCompanyName(company.name)} items={items} />
      ) : (
        <p className="foot-note cl-hint">{target ? "That company was not found." : "Search for a company to preview its client link."}</p>
      )}
    </>
  );
}

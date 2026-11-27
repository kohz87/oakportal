import type { Metadata } from "next";
import { Button, PageHead, SelectInput } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { firstParam } from "@/lib/url/first-param";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { listCompanies } from "@/server/companies/list-companies";
import { readCompanyScope } from "../_shared/read-company-scope";
import { ClientLinkPhone } from "./_components/ClientLinkPhone";
import { loadClientLinkItems } from "./_lib/load-client-link-items";

export const metadata: Metadata = { title: "Preview a client link · Oakportal" };

// A staff-side preview of the page a client opens from a secure link: what is left to sign and upload for one company.
// It only reads. Each card opens the single-item preview (envelope or document request).
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireCtx();
  const picked = firstParam((await searchParams).company);
  const { rows } = await listCompanies(ctx, {});
  const scoped = await readCompanyScope(ctx);
  const company = rows.find((row) => row.id === (picked ?? scoped)) ?? rows[0];
  const [firm, items] = await Promise.all([
    getWorkspaceFirm(ctx.workspaceId),
    company ? loadClientLinkItems(ctx, company.id) : Promise.resolve([]),
  ]);
  return (
    <>
      <PageHead
        breadcrumb="Client view"
        title="Preview a client link"
        subtitle="What a client sees from their secure link; no account needed"
      />
      <form method="get" className="acts cl-pick">
        <SelectInput
          name="company"
          aria-label="Company to preview"
          defaultValue={company?.id}
          options={rows.map((row) => ({ value: row.id, label: row.name }))}
        />
        <Button type="submit">Show</Button>
      </form>
      {company ? (
        <ClientLinkPhone firmName={firm.name} companyName={company.name} items={items} />
      ) : (
        <p className="foot-note">There are no companies to preview yet.</p>
      )}
    </>
  );
}

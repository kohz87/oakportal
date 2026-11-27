import type { Metadata } from "next";
import { EmptyState } from "@/components/ui";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { buildOwnerOptions } from "../_lib/build-owner-options";
import { CompanyHead } from "./_components/CompanyHead";
import { firstParam } from "@/lib/url/first-param";
import { loadCompany } from "./_components/load-company";
import { normalizeTab } from "./_components/company-tabs";
import { TabBody } from "./_components/TabBody";

export const metadata: Metadata = { title: "Client page · Oakportal" };

// The client page: the head card with stage, risk and owner, then the tab named in ?tab=. ?more=1 shows the extra cards the card's More menu offers on the Profile and Billing tabs.
export default async function Page(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string | string[]; more?: string | string[] }>;
}) {
  const { id } = await props.params;
  const search = await props.searchParams;
  const tab = normalizeTab(firstParam(search.tab));
  const loaded = await loadCompany(id);
  if (!loaded.ok) {
    return (
      <section className="card">
        <EmptyState title="You cannot open this client" description={loaded.message} />
      </section>
    );
  }
  const ownerOptions = buildOwnerOptions(await listWorkspaceMembers(loaded.ctx), loaded.ctx.userId);
  return (
    <>
      <CompanyHead companyId={id} view={loaded.view} tab={tab} ownerOptions={ownerOptions} />
      <TabBody tab={tab} companyId={id} view={loaded.view} ctx={loaded.ctx} showMore={firstParam(search.more) === "1"} />
    </>
  );
}

import { ButtonLink, EmptyState } from "@/components/ui";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { buildOwnerOptions } from "../_lib/build-owner-options";
import { CompanyHead } from "./_components/CompanyHead";
import { firstParam } from "@/lib/url/first-param";
import { readSort } from "@/lib/sort/read-sort";
import { safeBackHref } from "@/lib/surface/safe-back-href";
import { titleMetadata } from "../../_shared/title-metadata";
import { loadCompany } from "./_components/load-company";
import { normalizeTab } from "./_components/company-tabs";
import { loadSharePointConnector } from "@/server/sharepoint/load-sharepoint-connector";
import { TabBody } from "./_components/TabBody";

export const generateMetadata = titleMetadata("company");

// The client page: the head card with stage, risk and owner, then the tab named in ?tab=. ?more=1 shows the extra cards the Profile and Billing tabs' buttons reveal.
export default async function Page(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string | string[]; more?: string | string[]; back?: string | string[] }>;
}) {
  const { id } = await props.params;
  const search = await props.searchParams;
  const tab = normalizeTab(firstParam(search.tab));
  // Set by the deadline drawer, so the person can return to the list they came from.
  const back = safeBackHref(search.back, "");
  const loaded = await loadCompany(id);
  if (!loaded.ok) {
    return (
      <section className="card">
        <EmptyState title="You cannot open this client" description={loaded.message} />
      </section>
    );
  }
  const ownerOptions = buildOwnerOptions(await listWorkspaceMembers(loaded.ctx), loaded.ctx.userId);
  const sharePointOn = loaded.view.sharePointFolder ? (await loadSharePointConnector(loaded.ctx)) !== null : false;
  return (
    <>
      {back.startsWith("/deadlines") ? (
        <div className="acts">
          <ButtonLink size="sm" href={back}>Back to deadlines</ButtonLink>
        </div>
      ) : null}
      <CompanyHead companyId={id} view={loaded.view} tab={tab} ownerOptions={ownerOptions} sharePointOn={sharePointOn} />
      <TabBody tab={tab} companyId={id} view={loaded.view} ctx={loaded.ctx} showMore={firstParam(search.more) === "1"} sort={readSort(search, ["feeDescription", "periodLabel", "statusLabel", "amountLabel"])} />
    </>
  );
}

import { ButtonLink, EmptyState } from "@/components/ui";
import { CompanyHead } from "./_components/CompanyHead";
import { firstParam } from "@/lib/url/first-param";
import { readSort } from "@/lib/sort/read-sort";
import { readPage } from "@/lib/url/read-page";
import { safeBackHref } from "@/lib/surface/safe-back-href";
import { titleMetadata } from "../../_shared/title-metadata";
import { loadCompany } from "./_components/load-company";
import { loadHeadControls } from "./_components/load-head-controls";
import { normalizeTab } from "./_components/company-tabs";
import { loadSharePointConnector } from "@/server/sharepoint/load-sharepoint-connector";
import { TabBody } from "./_components/TabBody";
import { parseTaskShow } from "./_components/task-show";

export const generateMetadata = titleMetadata("company");

// The client page: the head card with its facts (stage, owner, risk and more), then the tab named in ?tab=. ?show= is the Tasks tab's filter. ?more=1 shows the extra cards the Profile and Billing tabs' buttons reveal.
export default async function Page(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string | string[]; more?: string | string[]; back?: string | string[]; show?: string | string[]; page?: string | string[] }>;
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
  // Only a person who may edit the client gets the stage and owner as menus.
  const { canUpdate, ownerOptions } = await loadHeadControls(loaded.ctx);
  const sharePointOn = loaded.view.sharePointFolder ? (await loadSharePointConnector(loaded.ctx)) !== null : false;
  return (
    <>
      {back.startsWith("/deadlines") ? (
        <div className="acts">
          <ButtonLink size="sm" href={back}>Back to deadlines</ButtonLink>
        </div>
      ) : null}
      <CompanyHead companyId={id} view={loaded.view} tab={tab} ownerOptions={ownerOptions} sharePointOn={sharePointOn} canUpdate={canUpdate} />
      <TabBody tab={tab} companyId={id} view={loaded.view} ctx={loaded.ctx} show={parseTaskShow(firstParam(search.show))} showMore={firstParam(search.more) === "1"} canEdit={canUpdate} page={readPage(search.page)} sort={readSort(search, ["feeDescription", "periodLabel", "statusLabel", "amountLabel"])} />
    </>
  );
}

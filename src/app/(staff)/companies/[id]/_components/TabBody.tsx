import type { Ctx } from "@/lib/ctx/types";
import type { SortState } from "@/lib/sort/sort-types";
import { ActivityTab } from "./ActivityTab";
import type { CompanyTab } from "./company-tabs";
import type { CompanyView } from "./company-view";
import { BillingTab } from "./BillingTab";
import { ContactsTab } from "./ContactsTab";
import { toFolderView } from "./documents/to-folder-view";
import { DocumentsTab } from "./DocumentsTab";
import { OverviewTab } from "./OverviewTab";
import { ProfileTab } from "./ProfileTab";
import { ScreeningTab } from "./ScreeningTab";
import { ServicesTab } from "./ServicesTab";
import { SigningTab } from "./SigningTab";
import type { TaskShow } from "./task-show";
import { TasksTab } from "./TasksTab";

export interface TabBodyProps {
  tab: CompanyTab;
  companyId: string;
  view: CompanyView;
  ctx: Ctx;
  /** ?more=1: the Profile registers or the Billing fee lines and agreements, which the card's More menu reveals. */
  showMore?: boolean;
  /** ?sort= and ?dir= on the company page: the order of the Billing tab's occurrences. */
  sort?: SortState;
  /** ?show= on the Tasks tab: open, done or all. */
  show?: TaskShow;
  /** companies:update: the Profile tab's share capital and directors' fees cards show their actions. */
  canEdit?: boolean;
  /** ?page= on the company page: the page of the Tasks, Signing or Billing list (the tab links drop it, so a new tab starts at page 1). */
  page?: number;
}

// Picks the body for the active tab.
export function TabBody({ tab, companyId, view, ctx, showMore = false, sort, show = "open", canEdit = false, page = 1 }: TabBodyProps) {
  if (tab === "overview") return <OverviewTab companyId={companyId} view={view} ctx={ctx} />;
  if (tab === "profile") return <ProfileTab companyId={companyId} view={view} ctx={ctx} showMore={showMore} canEdit={canEdit} />;
  if (tab === "tasks") return <TasksTab companyId={companyId} companyName={view.company.name} ctx={ctx} show={show} page={page} />;
  if (tab === "contacts") return <ContactsTab companyId={companyId} view={view} />;
  if (tab === "screening") return <ScreeningTab companyId={companyId} view={view} ctx={ctx} />;
  if (tab === "services") return <ServicesTab companyId={companyId} companyName={view.company.name} ctx={ctx} />;
  if (tab === "activity") return <ActivityTab companyId={companyId} ctx={ctx} />;
  if (tab === "documents") return <DocumentsTab companyId={companyId} ctx={ctx} folder={toFolderView(view.sharePointFolder)} />;
  if (tab === "billing") return <BillingTab companyId={companyId} showMore={showMore} sort={sort} page={page} />;
  return <SigningTab companyId={companyId} ctx={ctx} page={page} />;
}

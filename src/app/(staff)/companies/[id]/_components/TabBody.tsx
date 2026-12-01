import type { Ctx } from "@/lib/ctx/types";
import { ActivityTab } from "./ActivityTab";
import type { CompanyTab } from "./company-tabs";
import type { CompanyView } from "./company-view";
import { BillingTab } from "./BillingTab";
import { ContactsTab } from "./ContactsTab";
import { DocumentsTab } from "./DocumentsTab";
import { OverviewTab } from "./OverviewTab";
import { ProfileTab } from "./ProfileTab";
import { ScreeningTab } from "./ScreeningTab";
import { ServicesTab } from "./ServicesTab";
import { SigningTab } from "./SigningTab";

export interface TabBodyProps {
  tab: CompanyTab;
  companyId: string;
  view: CompanyView;
  ctx: Ctx;
  /** ?more=1: the Profile registers or the Billing fee lines and agreements, which the card's More menu reveals. */
  showMore?: boolean;
}

// Picks the body for the active tab.
export function TabBody({ tab, companyId, view, ctx, showMore = false }: TabBodyProps) {
  if (tab === "overview") return <OverviewTab companyId={companyId} view={view} ctx={ctx} />;
  if (tab === "profile") return <ProfileTab companyId={companyId} view={view} showMore={showMore} />;
  if (tab === "contacts") return <ContactsTab companyId={companyId} view={view} />;
  if (tab === "screening") return <ScreeningTab companyId={companyId} view={view} ctx={ctx} />;
  if (tab === "services") return <ServicesTab companyId={companyId} companyName={view.company.name} ctx={ctx} />;
  if (tab === "activity") return <ActivityTab companyId={companyId} ctx={ctx} />;
  if (tab === "documents") return <DocumentsTab companyId={companyId} ctx={ctx} folderName={view.sharePointFolder?.folderName ?? null} companyName={view.company.name} />;
  if (tab === "billing") return <BillingTab companyId={companyId} showMore={showMore} />;
  return <SigningTab companyId={companyId} ctx={ctx} />;
}

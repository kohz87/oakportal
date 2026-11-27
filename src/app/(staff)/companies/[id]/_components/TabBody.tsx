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
}

// Picks the body for the active tab.
export function TabBody({ tab, companyId, view, ctx }: TabBodyProps) {
  if (tab === "overview") return <OverviewTab companyId={companyId} view={view} ctx={ctx} />;
  if (tab === "profile") return <ProfileTab companyId={companyId} view={view} />;
  if (tab === "contacts") return <ContactsTab companyId={companyId} view={view} />;
  if (tab === "screening") return <ScreeningTab companyId={companyId} view={view} />;
  if (tab === "services") return <ServicesTab companyId={companyId} ctx={ctx} />;
  if (tab === "activity") return <ActivityTab companyId={companyId} ctx={ctx} />;
  if (tab === "documents") return <DocumentsTab companyId={companyId} ctx={ctx} folderName={view.sharePointFolder?.folderName ?? null} />;
  if (tab === "billing") return <BillingTab companyId={companyId} />;
  return <SigningTab companyId={companyId} ctx={ctx} />;
}

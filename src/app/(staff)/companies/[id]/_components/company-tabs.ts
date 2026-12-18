// The client page's tabs, in the mockup's order and labels. "history" is accepted as an alias for "activity".
export const COMPANY_TABS = [
  { value: "overview", label: "Overview" },
  { value: "profile", label: "Company profile" },
  { value: "tasks", label: "Tasks" },
  { value: "contacts", label: "Contact details" },
  { value: "services", label: "Services" },
  { value: "screening", label: "Screening" },
  { value: "documents", label: "Documents" },
  { value: "signing", label: "Signing" },
  { value: "billing", label: "Billing" },
  { value: "activity", label: "Activity" },
] as const;

export type CompanyTab = (typeof COMPANY_TABS)[number]["value"];

const ALIASES: Record<string, string> = { history: "activity" };

// Reads ?tab= and falls back to Overview for anything unknown.
export function normalizeTab(raw: string | undefined): CompanyTab {
  if (!raw) return "overview";
  const wanted = ALIASES[raw] ?? raw;
  const found = COMPANY_TABS.find((tab) => tab.value === wanted);
  return found ? found.value : "overview";
}

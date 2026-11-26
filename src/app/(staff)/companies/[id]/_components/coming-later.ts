// Tabs whose modules are built in a later phase of the workplan. They show no fake data.
export type LaterTab = "services" | "documents" | "signing" | "billing";

export const LATER_TABS: Record<LaterTab, { title: string; description: string }> = {
  services: {
    title: "Services come with Phase 2",
    description: "The services roster, deadlines and billing links for this company are built in the Work phase.",
  },
  documents: {
    title: "Documents come with Phase 3",
    description: "The company vault, document requests and the SharePoint folder are built in the Documents phase.",
  },
  signing: {
    title: "Signing comes with Phase 3",
    description: "Envelopes for this company are built with e-signing in the Documents phase.",
  },
  billing: {
    title: "Billing comes with Phase 4",
    description: "Billing occurrences for this company are built in the Money phase.",
  },
};

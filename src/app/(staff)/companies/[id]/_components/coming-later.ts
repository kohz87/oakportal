// Tabs whose modules are built in a later phase of the workplan. They show no fake data.
export type LaterTab = "signing" | "billing";

export const LATER_TABS: Record<LaterTab, { title: string; description: string }> = {
  signing: {
    title: "Signing comes with Phase 3",
    description: "Envelopes for this company are built with e-signing in the Documents phase.",
  },
  billing: {
    title: "Billing comes with Phase 4",
    description: "Billing occurrences for this company are built in the Money phase.",
  },
};

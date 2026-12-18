// Lifecycle stages in order, as the Client stage menu lists them.
export const STAGE_STEPS = [
  { value: "PROSPECT", label: "Prospect" },
  { value: "ONBOARDING", label: "Onboarding" },
  { value: "ACTIVE", label: "Active" },
  { value: "DORMANT", label: "Dormant" },
  { value: "CEASED", label: "Ceased" },
] as const;

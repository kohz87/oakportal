const CADENCE: Record<string, string> = {
  MONTHLY: "Monthly",
  QUARTERLY: "Quarterly",
  SEMI_ANNUALLY: "Half-yearly",
  ANNUALLY: "Yearly",
  ONE_TIME: "One-time",
  AD_HOC: "Ad hoc",
  CUSTOM: "Custom",
};

export function cadenceLabel(cadence: string): string {
  return CADENCE[cadence] ?? cadence;
}

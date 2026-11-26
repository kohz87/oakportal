const LABELS: Record<string, string> = {
  MONTHLY: "Monthly",
  QUARTERLY: "Quarterly",
  SEMI_ANNUALLY: "Semi-annually",
  ANNUALLY: "Annually",
  ONE_TIME: "One time",
  AD_HOC: "Ad hoc",
};

// Cadence as the catalog shows it. A CUSTOM cadence shows its own label.
export function cadenceLabel(cadence: string, customLabel: string | null): string {
  if (cadence === "CUSTOM") return customLabel?.trim() || "Custom";
  return LABELS[cadence] ?? cadence;
}

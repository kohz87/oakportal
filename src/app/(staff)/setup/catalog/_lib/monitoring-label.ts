const LABELS: Record<string, string> = {
  CORPORATE_TAX: "Corporate tax",
  CORPORATE_SECRETARIAL: "Corporate secretarial",
  NOMINEE_DIRECTOR: "Nominee director",
};

// Monitoring profile as a checkbox label.
export function monitoringLabel(profile: string): string {
  return LABELS[profile] ?? profile;
}

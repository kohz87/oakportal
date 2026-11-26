import type { TieredPricingIssue } from "./tiered/tiered-pricing-types";

// Tier problems keyed the way the form names its fields, e.g. "tiers.0.upTo".
export function tierIssuesToFieldErrors(issues: TieredPricingIssue[]): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join(".");
    (errors[key] ??= []).push(issue.message);
  }
  return errors;
}

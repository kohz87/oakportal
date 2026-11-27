export interface ServiceWarningInput {
  serviceName: string;
  /** At least one live fee line, or billing marked as not required. */
  hasBillingRule: boolean;
  /** The company has no owner. */
  noOwner: boolean;
  /** Open deadlines of this service already past their due date. */
  overdueDeadlines: number;
}

// The warnings for one active service, as short lines: no billing rule, no owner, overdue deadlines.
export function computeServiceWarnings(input: ServiceWarningInput): string[] {
  const warnings: string[] = [];
  if (!input.hasBillingRule) warnings.push("No billing rule: " + input.serviceName);
  if (input.noOwner) warnings.push("No owner");
  if (input.overdueDeadlines > 0) {
    warnings.push(input.overdueDeadlines === 1 ? "1 overdue deadline: " + input.serviceName : input.overdueDeadlines + " overdue deadlines: " + input.serviceName);
  }
  return warnings;
}

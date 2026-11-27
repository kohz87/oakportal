export interface ServiceWarningInput {
  serviceName: string;
  /** At least one live fee line, or billing marked as not required. */
  hasBillingRule: boolean;
  /** The company has no owner. */
  noOwner: boolean;
  /** Open deadlines of this service already past their due date. */
  overdueDeadlines: number;
  /** Leave the service name off each line, for a row that already names the service. Default: name included. */
  bare?: boolean;
}

// The warnings for one active service, as short lines: no billing rule, no owner, overdue deadlines.
export function computeServiceWarnings(input: ServiceWarningInput): string[] {
  const warnings: string[] = [];
  const tail = input.bare ? "" : ": " + input.serviceName;
  if (!input.hasBillingRule) warnings.push("No billing rule" + tail);
  if (input.noOwner) warnings.push("No owner");
  if (input.overdueDeadlines > 0) {
    warnings.push(input.overdueDeadlines === 1 ? "1 overdue deadline" + tail : input.overdueDeadlines + " overdue deadlines" + tail);
  }
  return warnings;
}

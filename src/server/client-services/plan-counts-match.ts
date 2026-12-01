import type { ServiceDeadlineSetupPreview } from "./preview-service-deadline-setup";

/** The counts a person saw in the preview and confirmed. */
export type SetupPlanCounts = Pick<ServiceDeadlineSetupPreview, "rulesToAttach" | "toAdd" | "toLink" | "toRedate" | "toCancel">;

// True when a fresh preview holds the same counts as the ones the person confirmed, so the setup applies only the plan they saw.
export function planCountsMatch(confirmed: SetupPlanCounts, fresh: ServiceDeadlineSetupPreview): boolean {
  return (
    confirmed.rulesToAttach === fresh.rulesToAttach &&
    confirmed.toAdd === fresh.toAdd &&
    confirmed.toLink === fresh.toLink &&
    confirmed.toRedate === fresh.toRedate &&
    confirmed.toCancel === fresh.toCancel
  );
}

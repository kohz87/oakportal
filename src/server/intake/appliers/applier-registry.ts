import { communicationApplier } from "./communication-applier";
import { companyAddressApplier } from "./company-address-applier";
import { companyProfileApplier } from "./company-profile-applier";
import { contactApplier } from "./contact-applier";
import type { IntakeApplier } from "./intake-applier";

// Every applier that can write an accepted change. A resource or field without one is refused.
export const INTAKE_APPLIERS: readonly IntakeApplier[] = [
  companyProfileApplier,
  companyAddressApplier,
  contactApplier,
  communicationApplier,
];

import type { AgreementPart } from "@/lib/templates/sections/agreement-attrs-schema";

// What each block filled from an agreement is called on screen.
export const AGREEMENT_PART_LABELS: Record<AgreementPart, string> = {
  services: "Services of the agreement",
  fees: "Fee table of the agreement",
  companies: "Companies of the agreement",
};

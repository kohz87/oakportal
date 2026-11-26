import type { CompanyStage } from "@/generated/prisma/client";

const LABELS: Record<CompanyStage, string> = {
  PROSPECT: "Prospect",
  ONBOARDING: "Onboarding",
  ACTIVE: "Active",
  DORMANT: "Dormant",
  CEASED: "Ceased",
};

// Readable name for a company lifecycle stage.
export function stageLabel(stage: CompanyStage): string {
  return LABELS[stage];
}

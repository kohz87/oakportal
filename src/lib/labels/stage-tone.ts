import type { PillTone } from "@/components/ui";
import type { CompanyStage } from "@/generated/prisma/client";

const TONES: Record<CompanyStage, PillTone> = {
  PROSPECT: "violet",
  ONBOARDING: "blue",
  ACTIVE: "green",
  DORMANT: "grey",
  CEASED: "grey",
};

// Pill colour for a company lifecycle stage.
export function stageTone(stage: CompanyStage): PillTone {
  return TONES[stage];
}

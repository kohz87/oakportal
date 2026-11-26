import type { RiskRating } from "@/generated/prisma/client";

const LABELS: Record<RiskRating, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  NOT_RATED: "Not rated",
};

// Readable name for a risk rating, as the mockup shows it.
export function riskLabel(risk: RiskRating): string {
  return LABELS[risk];
}

import type { PillTone } from "@/components/ui";

const TONES: Record<string, PillTone> = { LOW: "green", MEDIUM: "amber", HIGH: "red", NOT_RATED: "grey" };

// Pill colour for a risk rating. An unknown value is grey, never green.
export function riskTone(risk: string): PillTone {
  return TONES[risk] ?? "grey";
}

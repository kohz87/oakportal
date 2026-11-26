import { humanizeEnum } from "./humanize-enum";

// Text for the risk pill: "High risk", or "Not rated".
export function riskText(risk: string): string {
  if (risk === "NOT_RATED") return "Not rated";
  return humanizeEnum(risk) + " risk";
}

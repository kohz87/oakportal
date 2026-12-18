import { riskText } from "./risk-text";

// Text for the header's Risk assessment fact: "Not assessed" for a company nobody has rated yet, otherwise "Low risk", "High risk" and so on.
export function riskAssessmentText(risk: string): string {
  if (risk === "NOT_RATED") return "Not assessed";
  return riskText(risk);
}

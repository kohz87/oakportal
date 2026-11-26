import type { PillTone } from "@/components/ui";

// The pill colour for an audit action: proposals are violet, declines red, everything else blue.
export function actionTone(action: string): PillTone {
  if (action.includes("PROPOSAL")) return "violet";
  if (action.includes("DECLINED")) return "red";
  return "blue";
}

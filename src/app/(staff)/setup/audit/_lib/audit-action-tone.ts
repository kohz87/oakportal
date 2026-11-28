import type { PillTone } from "@/components/ui";
import { auditActionTone } from "@/lib/labels/audit-action-tone";

// The pill colour for an audit action: sent and proposals violet, declines and removals red, additions green, other changes blue.
export function actionTone(action: string): PillTone {
  if (action.includes("PROPOSAL")) return "violet";
  if (action.includes("DECLINED")) return "red";
  const tone = auditActionTone(action);
  return tone === "grey" ? "blue" : tone;
}

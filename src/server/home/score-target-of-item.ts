import type { HomeItem } from "./home-item";
import { stripIdPrefix } from "./strip-id-prefix";

export type ScoreHandKind = "HAND_COMPANY" | "OVERDUE_DEADLINES" | "DECLINED_ENVELOPE" | "INTAKE_ITEM" | "PIPELINE_STEP";
export type ScoreHandResource = "companies" | "deadlines" | "esigning" | "intake" | "tasks";

// What Score would be handed for a Home item: the trigger kind, the resource and the record id.
export interface ScoreTarget {
  kind: ScoreHandKind;
  resource: ScoreHandResource;
  resourceId: string | null;
}

// The Score hand-over that fits a Home item, or null when Score has no trigger for it (a deadline that is not late yet,
// an expired envelope, a failed batch and so on). Billing gaps and overdue requests are handed over by company.
export function scoreTargetOf(item: HomeItem): ScoreTarget | null {
  switch (item.source) {
    case "overdue-deadline":
      return { kind: "OVERDUE_DEADLINES", resource: "deadlines", resourceId: stripIdPrefix(item.id, "deadline-") };
    case "overdue-task":
      return { kind: "PIPELINE_STEP", resource: "tasks", resourceId: stripIdPrefix(item.id, "task-") };
    case "week-task":
      return { kind: "PIPELINE_STEP", resource: "tasks", resourceId: stripIdPrefix(item.id, "week-task-") };
    case "attention-envelope":
      return item.declined === true
        ? { kind: "DECLINED_ENVELOPE", resource: "esigning", resourceId: stripIdPrefix(item.id, "envelope-") }
        : null;
    case "pending-approval":
      return { kind: "INTAKE_ITEM", resource: "intake", resourceId: stripIdPrefix(item.id, "proposal-") };
    case "coverage-error":
    case "coverage":
    case "overdue-request":
      return item.companyId ? { kind: "HAND_COMPANY", resource: "companies", resourceId: item.companyId } : null;
    default:
      return null;
  }
}

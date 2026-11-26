import { coverageIssueMessage } from "@/server/billing/coverage/coverage-issue-message";
import type { HomeItem } from "./home-item";
import { instantDayKey } from "./instant-day-key";

export interface CoverageRow {
  id: string;
  type: Parameters<typeof coverageIssueMessage>[0];
  severity: string;
  companyId: string;
  firstDetectedAt: Date;
}

export function toItem(row: CoverageRow, companyName: string | null, forStartHere: boolean): HomeItem {
  const blocking = row.severity === "ERROR";
  return {
    id: "coverage-" + row.id,
    source: forStartHere ? "coverage-error" : "coverage",
    title: companyName ?? "Billing",
    context: coverageIssueMessage(row.type),
    href: "/money/billing",
    tone: blocking ? "red" : "amber",
    companyId: row.companyId,
    companyName,
    dayKey: instantDayKey(row.firstDetectedAt),
    pill: forStartHere ? "Start here · Billing gap" : null,
    scoreDrafted: false,
  };
}

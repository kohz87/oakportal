import { Pill, type PillTone } from "@/components/ui/Pill";
import type { FinancialReviewStatus } from "@/server/vault/financial/financial-types";

const LABEL: Record<FinancialReviewStatus, string> = {
  EXTRACTED: "Extracted",
  IN_REVIEW: "In review",
  APPROVED: "Approved",
};

const TONE: Record<FinancialReviewStatus, PillTone> = {
  EXTRACTED: "blue",
  IN_REVIEW: "amber",
  APPROVED: "green",
};

// The review status of a financial reading as a pill. "Approved" is the green one.
export function FinancialStatusPill({ status }: { status: FinancialReviewStatus }) {
  return <Pill tone={TONE[status]}>{LABEL[status]}</Pill>;
}

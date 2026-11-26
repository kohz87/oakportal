import type { PillTone } from "@/components/ui";

export type AgreementStatus = "DRAFT" | "EFFECTIVE" | "CANCELLED";

// The label and tone for an agreement status pill.
export function agreementStatusView(status: AgreementStatus): { label: string; tone: PillTone } {
  if (status === "EFFECTIVE") return { label: "Effective", tone: "green" };
  if (status === "CANCELLED") return { label: "Cancelled", tone: "grey" };
  return { label: "Draft", tone: "amber" };
}

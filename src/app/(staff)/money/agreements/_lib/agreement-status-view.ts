import type { PillTone } from "@/components/ui";

export type AgreementStatus = "DRAFT" | "EFFECTIVE" | "CANCELLED";

// The label and tone for an agreement status pill. A cancelled agreement that was activated was terminated; one never activated was a draft.
export function agreementStatusView(status: AgreementStatus, activatedAt: string | null): { label: string; tone: PillTone } {
  if (status === "EFFECTIVE") return { label: "Effective", tone: "green" };
  if (status === "CANCELLED") return { label: activatedAt ? "Terminated" : "Cancelled draft", tone: "grey" };
  return { label: "Draft", tone: "amber" };
}

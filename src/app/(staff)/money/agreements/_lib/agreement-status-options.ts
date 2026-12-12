import type { AgreementStatusFilter } from "@/server/agreements/agreement-status-where";

// Choices of the agreements Status filter, in the order their pills show.
export const AGREEMENT_STATUS_OPTIONS: readonly { value: AgreementStatusFilter; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "effective", label: "Effective" },
  { value: "terminated", label: "Terminated" },
  { value: "cancelled-draft", label: "Cancelled draft" },
];

import type { PillTone } from "@/components/ui";

// Stage types a pipeline stage can take, in the order of the mockup's "Add a stage" chips, with the mockup's colour for each.
export const STAGE_TYPE_OPTIONS: readonly { value: string; label: string; tone: PillTone }[] = [
  { value: "MANUAL", label: "Manual task", tone: "grey" },
  { value: "COMPANY_PROFILE", label: "Company profile", tone: "blue" },
  { value: "FORM_REQUEST", label: "Form request", tone: "blue" },
  { value: "DOCUMENT_REQUEST", label: "Document request", tone: "blue" },
  { value: "APPROVAL", label: "Approval", tone: "violet" },
  { value: "DOCUMENT_GENERATION", label: "Document generation", tone: "green" },
  { value: "ESIGNING", label: "E-signing", tone: "green" },
  { value: "CREATE_SERVICE", label: "Create service", tone: "green" },
  { value: "WAIT_UNTIL", label: "Wait until a date", tone: "grey" },
  { value: "AGENT_STEP", label: "Agent step (Score)", tone: "amber" },
];

export function stageTypeLabel(actionType: string): string {
  return STAGE_TYPE_OPTIONS.find((item) => item.value === actionType)?.label ?? actionType;
}

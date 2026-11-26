// Stage types a pipeline stage can take, in the order the builder offers them.
export const STAGE_TYPE_OPTIONS: readonly { value: string; label: string }[] = [
  { value: "MANUAL", label: "Manual task" },
  { value: "COMPANY_PROFILE", label: "Company profile" },
  { value: "DOCUMENT_GENERATION", label: "Document generation" },
  { value: "ESIGNING", label: "E-signing" },
];

export function stageTypeLabel(actionType: string): string {
  return STAGE_TYPE_OPTIONS.find((item) => item.value === actionType)?.label ?? actionType;
}

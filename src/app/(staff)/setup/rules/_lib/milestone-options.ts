import type { BusinessDayMode, ExpressionMode, MilestoneType } from "./milestone-draft";

export const MILESTONE_TYPE_OPTIONS: readonly { value: MilestoneType; label: string }[] = [
  { value: "STATUTORY", label: "Statutory" },
  { value: "CLIENT", label: "Client" },
  { value: "INTERNAL", label: "Internal" },
];

export const BUSINESS_DAY_OPTIONS: readonly { value: BusinessDayMode; label: string }[] = [
  { value: "NONE", label: "None; the date stays as it is" },
  { value: "PREVIOUS", label: "Previous business day" },
  { value: "NEXT", label: "Next business day" },
];

export const EXPRESSION_MODE_OPTIONS: readonly { value: ExpressionMode; label: string }[] = [
  { value: "simple", label: "Simple" },
  { value: "json", label: "Advanced (JSON)" },
];

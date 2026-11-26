export type RecurrenceKind = "MONTHLY" | "QUARTERLY" | "SEMI_ANNUALLY" | "ANNUALLY" | "ONE_TIME" | "CUSTOM";

export type RecurrenceDraft = { kind: RecurrenceKind; interval: string };

export const RECURRENCE_KIND_OPTIONS: readonly { value: RecurrenceKind; label: string }[] = [
  { value: "MONTHLY", label: "Monthly" },
  { value: "QUARTERLY", label: "Quarterly" },
  { value: "SEMI_ANNUALLY", label: "Every six months" },
  { value: "ANNUALLY", label: "Annually" },
  { value: "ONE_TIME", label: "One time" },
  { value: "CUSTOM", label: "Every N months" },
];

import type { FieldChoice } from "@/lib/forms/options/field-choice";
import { sanitizeFormHtml } from "./sanitize-form-html";

// What the browser gets for one choice. The stored entry is never copied; nested choices are one level only.
export interface PublicChoiceOption {
  value: string;
  label: string;
  tooltip: string | null;
  detailHtml: string | null;
  other: { label: string; placeholder: string | null } | null;
  defaultSelected: boolean;
  requiredSelected: boolean;
  condition: Record<string, unknown> | null;
  childMode: "single" | "multiple";
  children: PublicChoiceOption[];
}

// Maps one typed choice. The detail is sanitised here, so the page never gets raw builder HTML.
export function toPublicOption(option: FieldChoice, children: PublicChoiceOption[] = []): PublicChoiceOption {
  return {
    value: option.value,
    label: option.label,
    tooltip: option.tooltipText,
    detailHtml: option.bodyHtml === null ? null : sanitizeFormHtml(option.bodyHtml),
    other: option.allowTextInput
      ? { label: option.textInputLabel ?? "Please specify", placeholder: option.textInputPlaceholder }
      : null,
    defaultSelected: option.defaultSelected,
    requiredSelected: option.requiredSelected,
    condition: option.condition,
    childMode: option.childSelectionMode,
    children,
  };
}

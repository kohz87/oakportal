import type { FormFieldType } from "@/generated/prisma/enums";
import type { InfoTint } from "@/lib/forms/tint-of-colour";
import type { FaqDefaultState } from "@/lib/forms/validation/field-validation";

// The question settings the builder edits, as read from one FormField. Type only: this file has no runtime code, so the
// client bundle never pulls server code through it.
export interface FieldSetup {
  hint: string;
  placeholder: string;
  helpTooltip: { enabled: boolean; mode: "hover" | "inline"; text: string };
  hideLabel: boolean;
  readOnly: boolean;
  showOnSummary: boolean;
  /** Company name questions: true when people must check the name before they go on. */
  nameCheckRequired: boolean;
  key: string;
  type: FormFieldType;
  defaultValue: string;
  info: {
    inputType: string | null;
    body: string;
    url: string;
    caption: string;
    showInPdf: boolean;
    inlineCard: boolean;
    bare: boolean;
    stopsProgress: boolean;
    tint: InfoTint | null;
    faq: {
      defaultState: FaqDefaultState;
      search: boolean;
      mainToggle: boolean;
      mainExpanded: boolean;
      items: { id: string; header: string; bodyHtml: string }[];
    };
  };
}

// Types and constants for the made-up "ZZ UX TEST" forms. Stored shapes mirror Oakcloud's (validation, options, condition,
// settings, response metadata). Definitions use these types only, so the coverage test can import them without a database.
import type { FormFieldType } from "../../../../src/generated/prisma/enums";
import type { FormInputType } from "../../../../src/lib/forms/input-type";

export type UxFieldType = FormFieldType;
export type UxInputType = FormInputType;
export type UxCondition = Record<string, unknown>;
export type UxValidation = Record<string, unknown>;

export interface UxOption {
  value?: string;
  label: string;
  bodyHtml?: string;
  tooltipText?: string;
  allowTextInput?: boolean;
  textInputLabel?: string;
  textInputPlaceholder?: string;
  defaultSelected?: boolean;
  requiredSelected?: boolean;
  condition?: UxCondition;
  childOptions?: UxOption[];
  childSelectionMode?: "single" | "multiple";
}

export interface UxFieldInput {
  // Optional: when missing, the key comes from the label (toFieldKey). Every definition gives one.
  key?: string;
  type: UxFieldType;
  label?: string;
  subtext?: string;
  helpText?: string;
  placeholder?: string;
  inputType?: UxInputType;
  options?: UxOption[];
  validation?: UxValidation;
  condition?: UxCondition;
  isRequired?: boolean;
  hideLabel?: boolean;
  layoutWidth?: number;
}

export type UxReviewStatus = "new" | "reviewed" | "needs_follow_up" | "archived";
export type UxAiKind = "warning" | "clear" | "resolved";

export interface UxUploadInput {
  fieldKey: string;
  name: string;
}

export interface UxResponse {
  name: string;
  email: string;
  // Days before the seed run; submittedAt is computed from it when the rows are written.
  daysAgo: number;
  reviewStatus: UxReviewStatus;
  locale: string;
  tags?: string[];
  // Answers by field key. A drawn signature is written as UX_SIGNATURE_MARK, which the seed replaces with a PNG data URL.
  answers: Record<string, unknown>;
  // Extra response metadata (for example nameCheckResults or companyIncorporation).
  metadata?: Record<string, unknown>;
  aiReview?: UxAiKind;
  upload?: UxUploadInput;
}

export interface UxForm {
  title: string;
  description: string;
  tags: string[];
  // Raw settings patch. The seed parses it with formSettingsPatchSchema and merges it with mergeFormSettings.
  settings: Record<string, unknown>;
  // Stored as given after the merge, for settings as an import leaves them (no saveAndContinue key, an old storage address).
  rawSettings?: Record<string, unknown>;
  // Template binding, set directly on the stored settings (the patch schema has no template key).
  template?: Record<string, unknown>;
  fields: UxFieldInput[];
  responses: UxResponse[];
}

// Stands in for a drawn signature inside a response's answers until the seed writes the PNG.
export const UX_SIGNATURE_MARK = "@drawn-signature";
export const UX_USER_AGENT = "Made-up Test Browser 1.0";
export const UX_TITLE_PREFIX = "ZZ UX TEST";

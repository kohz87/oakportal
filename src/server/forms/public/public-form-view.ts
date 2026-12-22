import type { FieldValidation } from "@/lib/forms/validation/field-validation";
import type { NameCheckResultValue } from "@/lib/forms/name-check/name-check-types";
import type { InfoTint } from "@/lib/forms/tint-of-colour";
import type { FaqBlock } from "./read-faq-block";
import type { PublicChoiceSettings } from "./to-choice-settings";
import type { PublicChoiceOption } from "./to-public-option";

export type Tint = InfoTint;
// Text or sanitised HTML, ready to show: the html form has already been through sanitizeFormHtml on the server.
export type RichContent = { kind: "text"; text: string } | { kind: "html"; html: string };
export interface FieldTooltip {
  content: RichContent;
  mode: "hover" | "click";
  tint: Tint;
}
export interface InfoBlock {
  kind: "text" | "heading" | "image" | "link";
  /** Headings only. */
  level: 1 | 2 | 3 | null;
  /** Plain text: the heading text, the link text or the image description. */
  title: string | null;
  /** The body, description or caption. */
  body: RichContent | null;
  /** An image (https) or link (http or https) address, already checked. */
  url: string | null;
  tint: Tint | null;
  bare: boolean;
  inline: boolean;
  /** Each side 0 to 80 pixels, or null when not set. */
  padding: { top: number | null; right: number | null; bottom: number | null; left: number | null } | null;
  /** An image or link block whose address was refused (the preview says so). */
  invalidUrl: boolean;
}

// What the public form shows for one question. type is the FormFieldType name.

export interface PublicFormField {
  id: string;
  key: string;
  type: string;
  label: string | null;
  helpText: string | null;
  placeholder: string | null;
  isRequired: boolean;
  hideLabel: boolean;
  isReadOnly: boolean;
  // True for an ID-number question (decided by the same rule as submissions): its value is never sent back to a page.
  isIdNumber: boolean;
  // The stored show or hide rule, in any of its shapes; a question with one never renders as browser-required.
  condition: unknown;
  /** Show the required star without the browser required attribute (a rule decides whether the question applies). */
  requiredMark?: boolean;
  options: PublicChoiceOption[];
  /** The layout and rules of a choice question (buttons, inline right, minimum ticks, own answer). */
  choice?: PublicChoiceSettings;
  /** An imported FAQ block (a paragraph with questions and answers). */
  faq?: FaqBlock;
  /** Tells a repeat-group marker from a page break. */
  inputType?: string | null;
  /** Set by the staff preview only: the question's rule in plain words. */
  ruleSummary?: string | null;
  /** Set by the staff preview only: the question has a rule Oakportal cannot check. */
  conditionUnsupported?: boolean;
  /** The stored validation rules, read by readFieldValidation (the layout, hint and rule settings of the question). */
  validation?: FieldValidation;
  /** Company name questions on a kept draft: the name last checked for this question and, when the server checked it, what it found. */
  nameCheck?: { seen: string | null; result: NameCheckResultValue | null };
  /** How wide the question sits on the page, as a percent (25, 33, 50, 66, 75 or 100). */
  layoutWidth?: number;
  /** The question's subtext, shown under its label. */
  hint?: RichContent | null;
  /** The help text as a tooltip, only when the question's tooltip is switched on. */
  tooltip?: FieldTooltip | null;
  /** A paragraph or HTML block read as an info block. */
  info?: InfoBlock | null;
  /** Help text that is stored but hidden because the tooltip is off (the preview tells staff). */
  helpTextHidden?: boolean;
}

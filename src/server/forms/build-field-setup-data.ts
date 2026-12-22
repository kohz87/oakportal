import { Prisma } from "@/generated/prisma/client";
import type { FormFieldType } from "@/generated/prisma/enums";
import { ValidationError } from "@/lib/errors";
import { INFO_TINTS } from "@/lib/forms/info-tints";
import { readStoredList } from "@/lib/forms/options/read-stored-list";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { mergeFieldValidation } from "@/lib/forms/validation/merge-field-validation";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { newId } from "@/lib/ids/new-id";
import { sanitizeFormHtml } from "./public/sanitize-form-html";
import type { FieldSetupPatch } from "./field-setup-patch-schema";
import { sameText } from "./same-text";
import { plainLabel } from "./plain-label";
import { toInputJson } from "./to-input-json";

const HINT_MAX = 500;

// What the question's row holds now. Only the columns and rules a patch can change are needed.
export interface FieldSetupSource {
  key: string;
  type: FormFieldType;
  inputType: string | null;
  subtext: string | null;
  placeholder: string | null;
  helpText: string | null;
  hideLabel: boolean;
  isReadOnly: boolean;
  options: unknown;
  validation: unknown;
}

export interface FieldSetupWrite {
  // Only the columns that change. A key is absent when its value stays as stored.
  columns: {
    subtext?: string | null;
    placeholder?: string | null;
    helpText?: string | null;
    hideLabel?: boolean;
    isReadOnly?: boolean;
    inputType?: string | null;
    options?: Prisma.InputJsonValue;
    validation?: Prisma.InputJsonValue | typeof Prisma.DbNull;
  };
  summaryKey?: boolean;
  newKey?: string;
  newType?: FormFieldType;
}

// Turns a setup patch into the column writes. HTML is cleaned here (text blocks, FAQ bodies, inline tooltips); plain text is
// stripped of tags. A display switch that is off is written as no key (Oakcloud's shape), except the search switch, which
// keeps false. Refuses a hint over 500 characters on a question that is not a text block, and a link that is not https.
export function buildFieldSetupData(field: FieldSetupSource, patch: FieldSetupPatch): FieldSetupWrite {
  const info = patch.info ?? {};
  const inputType = patch.inputType !== undefined ? patch.inputType : field.inputType;
  const htmlBody = inputType === "info_text" || inputType === "info_faq";
  const addressType = inputType === "info_image" || inputType === "info_url";
  const orNull = (text: string): string | null => (text.trim() === "" ? null : text);
  const flag = (value: boolean | undefined) => (value === undefined ? undefined : value || null);
  const columns: FieldSetupWrite["columns"] = {};

  // Body: the info body (HTML for text and FAQ blocks) or the hint (plain text, 500 characters at most).
  // An image's caption and a link's text are stored in the same column (subtext), as Oakcloud does.
  const bodyText = addressType && info.caption !== undefined ? info.caption : info.body !== undefined ? info.body : patch.subtext;
  if (bodyText !== undefined) {
    const plain = bodyText === null ? "" : plainLabel(bodyText, "");
    if (!htmlBody && plain.length > HINT_MAX) {
      const message = "Keep the hint to " + HINT_MAX + " characters or fewer.";
      throw new ValidationError(message, { subtext: [message] });
    }
    const next = bodyText === null ? null : htmlBody ? orNull(sanitizeFormHtml(bodyText)) : orNull(plain);
    if (next !== field.subtext) columns.subtext = next;
  }

  // Placeholder column: the address of an image or link block (https only; http too for a link), else the placeholder text. An
  // image or link block takes its address only from info.url.
  const typeChanged = patch.inputType !== undefined && patch.inputType !== field.inputType;
  if (info.url !== undefined && addressType) {
    if (orNull(info.url.trim()) !== field.placeholder) columns.placeholder = orNull(info.url.trim());
  } else if (patch.placeholder !== undefined && !addressType) {
    const next = patch.placeholder === null ? null : orNull(plainLabel(patch.placeholder, ""));
    if (next !== field.placeholder) columns.placeholder = next;
  }
  // Changing the information type: text kept for the old type (a text block's body, an image's caption or a link's text, or an
  // address) is not carried into a type that shows it differently, where it would stay hidden and be saved as something else.
  const category = (type: string | null) => (type === "info_text" ? "body" : type === "info_image" || type === "info_url" ? "caption" : "none");
  if (typeChanged && (field.inputType?.startsWith("info_") ?? false)) {
    if (category(field.inputType) !== category(inputType) && bodyText === undefined && field.subtext !== null) columns.subtext = null;
    const wasAddress = field.inputType === "info_image" || field.inputType === "info_url";
    if (wasAddress && !addressType && columns.placeholder === undefined && field.placeholder !== null) columns.placeholder = null;
  }
  // The address is checked against the type it ends up with, whenever the address or the type changes.
  if (addressType && (columns.placeholder !== undefined || typeChanged)) {
    const url = columns.placeholder !== undefined ? columns.placeholder : field.placeholder;
    let protocol = "";
    try {
      protocol = url === null ? "" : new URL(url).protocol;
    } catch {
      protocol = "";
    }
    if (url !== null && !(protocol === "https:" || (inputType === "info_url" && protocol === "http:"))) {
      const message = "Use a web address that starts with https://.";
      throw new ValidationError(message, { url: [message] });
    }
  }

  // Help column: the tooltip text (inline mode is HTML, hover is plain).
  const tooltipMode = patch.tooltipMode ?? readFieldValidation(field.validation).tooltipMode;
  const helpSource = patch.helpText;
  if (helpSource !== undefined) {
    const next = helpSource === null ? null : orNull(tooltipMode === "inline" ? sanitizeFormHtml(helpSource) : plainLabel(helpSource, ""));
    if (next !== field.helpText) columns.helpText = next;
  }

  if (patch.hideLabel !== undefined && patch.hideLabel !== field.hideLabel) columns.hideLabel = patch.hideLabel;
  if (patch.isReadOnly !== undefined && patch.isReadOnly !== field.isReadOnly) columns.isReadOnly = patch.isReadOnly;
  if (patch.inputType !== undefined && patch.inputType !== field.inputType) columns.inputType = patch.inputType;

  // FAQ items are the bare options list. An item that was not changed is kept exactly as stored (with any other keys it has);
  // a changed one keeps its stored keys with the new header and cleaned answer; a new item gets a fresh id.
  if (info.faqItems !== undefined) {
    const stored = readStoredList(field.options);
    const byValue = new Map<string, Record<string, unknown>>();
    for (const entry of stored) {
      const raw = asJsonRecord(entry);
      if (typeof raw.value === "string") byValue.set(raw.value, raw);
    }
    const list = info.faqItems.map((item) => {
      const raw = byValue.get(item.id);
      if (!raw) return { label: item.header, value: newId(), bodyHtml: sanitizeFormHtml(item.bodyHtml) };
      const sameHeader = sameText(typeof raw.label === "string" ? raw.label : null, item.header);
      const sameBody = sameText(typeof raw.bodyHtml === "string" ? raw.bodyHtml : "", item.bodyHtml);
      if (sameHeader && sameBody) return raw;
      return { ...raw, label: item.header, bodyHtml: sameBody ? raw.bodyHtml : sanitizeFormHtml(item.bodyHtml) };
    });
    if (JSON.stringify(list) !== JSON.stringify(stored)) columns.options = toInputJson(list);
  }

  // Validation keys: one merge, so every other stored key stays exactly as it was.
  // The tooltip switch is always written as true or false when help text is saved, never left to a default: the public page shows
  // help text only when it is true (as Oakcloud did), so a form never depends on a missing key.
  const storedRules = asJsonRecord(field.validation);
  const savesHelp = helpSource !== undefined && helpSource !== null && helpSource.trim() !== "";
  const rules: Record<string, unknown> = {
    tooltipEnabled: patch.tooltipEnabled ?? (savesHelp && typeof storedRules.tooltipEnabled !== "boolean" ? false : undefined),
    tooltipMode: patch.tooltipMode ?? (patch.tooltipEnabled === false ? null : undefined),
    nameCheckMode: patch.nameCheckMode,
    defaultValue: patch.defaultValue === undefined ? undefined : patch.defaultValue?.trim() || null,
    infoShowInPdf: flag(info.showInPdf),
    infoInlineCard: flag(info.inlineCard),
    infoBareStyle: flag(info.bare),
    infoStopsProgress: flag(info.stopsProgress),
    infoBackgroundColor: info.tint === undefined ? undefined : (INFO_TINTS.find((tint) => tint.id === info.tint)?.hex ?? null),
    faqDefaultState: info.faq?.defaultState,
    faqSearchEnabled: info.faq?.search,
    faqMainToggleEnabled: flag(info.faq?.mainToggle),
    faqMainDefaultExpanded: flag(info.faq?.mainExpanded),
  };
  const defined = Object.fromEntries(Object.entries(rules).filter(([, value]) => value !== undefined));
  const merged = mergeFieldValidation(field.validation, defined);
  if (JSON.stringify(merged) !== JSON.stringify(storedRules)) {
    columns.validation = Object.keys(merged).length === 0 ? Prisma.DbNull : toInputJson(merged);
  }

  const result: FieldSetupWrite = { columns };
  if (patch.showOnSummary !== undefined) result.summaryKey = patch.showOnSummary;
  if (patch.key !== undefined && patch.key !== field.key) result.newKey = patch.key;
  if (patch.type !== undefined && patch.type !== field.type) result.newType = patch.type;
  return result;
}

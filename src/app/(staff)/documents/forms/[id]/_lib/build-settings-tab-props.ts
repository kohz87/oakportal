// Reads a form (its stored settings and questions) into the props of the settings tab's cards. Settings are read only through
// readFormSettings, so an imported form shows what it really does (staff mail off, no switch key). Pure: no database.
import type { FormFieldType } from "@/generated/prisma/enums";
import type { CompletionSettings, NotificationSettings } from "@/lib/forms/settings/form-settings";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { isAnswerable } from "@/server/forms/answerable-types";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { fileNameQuestions } from "../../_lib/file-name-questions";

export interface SettingsFormInput {
  id: string;
  settings: unknown;
  fields: { id: string; key: string; label: string | null; type: FormFieldType; inputType?: string | null; validation: unknown }[];
}

export interface SettingsTabProps {
  formId: string;
  completion: CompletionSettings;
  /** Staff mail is on only when the stored switch is on. Imports have no switch, so it is off. */
  staffEmailOn: boolean;
  recipients: string[];
  attachmentMode: NotificationSettings["attachmentMode"];
  saveAndContinue: boolean;
  autoDeleteDays: number;
  acceptingResponses: boolean;
  closesAt: Date | null;
  hideLogo: boolean;
  hideFooter: boolean;
  pdfTemplate: string | null;
  /** Every question key in form order: all of them are names a file name may use. */
  questionKeys: string[];
  /** The questions the "Insert" list of a file name box offers. */
  fileNameQuestions: { key: string; label: string }[];
  /** Questions that can take an answer, in form order: the columns the responses list can show. */
  answerable: { key: string; label: string }[];
  /** Stored response columns that are answerable questions of this form. */
  summaryKeys: string[];
  /** Stored response columns that match no answerable question. Saving the list drops them. */
  unknownSummaryKeyCount: number;
  uploadQuestions: { id: string; key: string; label: string; template: string | null }[];
}

export function buildSettingsTabProps(form: SettingsFormInput): SettingsTabProps {
  // A question's label as plain text for a list (tags stripped; the key when the label is empty).
  const plainText = (label: string | null, key: string): string => (label ?? "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim() || key;
  const settings = readFormSettings(form.settings);
  const answerableFields = form.fields.filter((field) => isAnswerable(field.type));
  const answerable = answerableFields.map((field) => ({ key: field.key, label: plainText(field.label, field.key) }));
  const answerableKeys = new Set(answerable.map((item) => item.key));
  const storedSummary = settings.responseTable.summaryFieldKeys;
  const summaryKeys = storedSummary.filter((key) => answerableKeys.has(key));
  return {
    formId: form.id,
    completion: settings.completion,
    staffEmailOn: settings.notifications.enabled,
    recipients: settings.notifications.completionRecipientEmails,
    attachmentMode: settings.notifications.attachmentMode,
    saveAndContinue: settings.saveAndContinue,
    autoDeleteDays: settings.drafts.autoDeleteDays,
    acceptingResponses: settings.acceptingResponses,
    closesAt: settings.closesAt,
    hideLogo: settings.hideLogo,
    hideFooter: settings.hideFooter,
    pdfTemplate: settings.fileNaming.pdfTemplate,
    questionKeys: form.fields.map((field) => field.key),
    fileNameQuestions: fileNameQuestions(form.fields, new Set(readRepeatSections(form.fields).flatMap((section) => section.fields.map((member) => member.key)))),
    answerable,
    summaryKeys,
    unknownSummaryKeyCount: storedSummary.length - summaryKeys.length,
    uploadQuestions: form.fields
      .filter((field) => field.type === "FILE_UPLOAD")
      .map((field) => ({
        id: field.id,
        key: field.key,
        label: plainText(field.label, field.key),
        template: readFieldValidation(field.validation).uploadFileNameTemplate,
      })),
  };
}

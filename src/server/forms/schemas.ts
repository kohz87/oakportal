import { z } from "zod";
import { FormFieldType } from "@/generated/prisma/enums";
import { revealReasonSchema } from "@/lib/validation/reveal-reason-schema";
import { choiceCountMessage } from "./choice-count-message";
import { MAPPING_TARGET_KEYS } from "./mapping-targets";

const FIELD_TYPES = Object.values(FormFieldType) as [FormFieldType, ...FormFieldType[]];
const MAPPING_KEYS = MAPPING_TARGET_KEYS as unknown as [string, ...string[]];
const text = (max: number) => z.string().trim().max(max);
const idField = z.string().trim().min(1).max(64);
// Imported declaration wording runs long and country lists are long; the builder posts every choice back on each save.
const choiceList = z.array(z.string().trim().min(1).max(2000)).max(500);

export const createFormSchema = z.object({
  title: z.string().trim().min(1, "Give the form a name.").max(200),
  description: text(2000).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
});

export const updateFormSettingsSchema = z.object({
  formId: idField,
  title: z.string().trim().min(1, "Give the form a name.").max(200),
  description: text(2000).nullable(),
  tags: z.array(z.string().trim().min(1).max(40)).max(10),
});

export const setFormSaveLaterSchema = z.object({ formId: idField, saveAndContinue: z.boolean() });

export const addFormFieldSchema = z.object({
  formId: idField,
  type: z.enum(FIELD_TYPES),
  label: z.string().trim().min(1, "Give the question a label.").max(200),
  isRequired: z.boolean().default(false),
  choices: choiceList.default([]),
}).superRefine((value, ctx) => {
  const message = choiceCountMessage(value.type, value.choices);
  if (message) ctx.addIssue({ code: "custom", path: ["choices"], message });
});

export const updateFormFieldSchema = z.object({
  formId: idField,
  fieldId: idField,
  label: z.string().trim().min(1).max(200).optional(),
  helpText: text(500).nullable().optional(),
  placeholder: text(200).nullable().optional(),
  isRequired: z.boolean().optional(),
  hideLabel: z.boolean().optional(),
  layoutWidth: z.union([z.literal(50), z.literal(100)]).optional(),
  choices: choiceList.optional(),
  condition: z.object({ fieldKey: idField, equals: z.string().trim().min(1).max(2000) }).nullable().optional(),
  // Set when the person chose to replace an imported rule with the condition above.
  replaceRule: z.boolean().optional(),
});

// Everything the question panel saves at once. mapTo and presetId are left out when unchanged; null clears them.
export const saveFormFieldSchema = z.object({
  formId: idField,
  fieldId: idField,
  label: z.string().trim().min(1, "Give the question a label.").max(200),
  isRequired: z.boolean(),
  choices: choiceList.optional(),
  condition: z.object({ fieldKey: idField, equals: z.string().trim().min(1).max(2000) }).nullable().optional(),
  // Set when the person chose to replace an imported rule with the condition above.
  replaceRule: z.boolean().optional(),
  mapTo: z.enum(MAPPING_KEYS).nullable().optional(),
  presetId: idField.nullable().optional(),
});

export const removeFormFieldSchema = z.object({ formId: idField, fieldId: idField });

export const reorderFormFieldsSchema = z.object({
  formId: idField,
  fieldIds: z.array(idField).min(1).max(500),
});

export const setFieldMappingSchema = z.object({
  formId: idField,
  fieldId: idField,
  mapTo: z.enum(MAPPING_KEYS).nullable(),
});

export const setFieldOptionPresetSchema = z.object({
  formId: idField,
  fieldId: idField,
  presetId: idField.nullable(),
});

export const saveOptionPresetSchema = z.object({
  presetId: idField.optional(),
  name: z.string().trim().min(1, "Name the list.").max(120),
  options: z.array(z.string().trim().min(1).max(200)).min(1, "Add at least one option.").max(500),
});

export const listSubmissionsSchema = z.object({
  formId: idField,
  filter: z.enum(["all", "new", "flagged", "reviewed", "intake"]).default("all"),
  q: text(120).optional(),
});

export const submissionRefSchema = z.object({ formId: idField, submissionId: idField });

export const revealResponseIdNumbersSchema = submissionRefSchema.extend({ reason: revealReasonSchema });

export const submissionUploadRefSchema = submissionRefSchema.extend({ uploadId: idField });

export const markReviewedSchema = submissionRefSchema.extend({ reviewed: z.boolean() });

export const draftRefSchema = z.object({ formId: idField, draftId: idField });

export const submitFormAnswersSchema = z.object({
  formId: idField,
  answers: z.record(z.string(), z.unknown()),
  draftId: idField.nullable().optional(),
  contactLinkId: idField.nullable().optional(),
  // One-time token of the page render: a repeat of the same post answers with the first submission.
  submitToken: z.string().min(1).max(200).nullable().optional(),
});

export const saveFormDraftSchema = z.object({
  formId: idField,
  draftId: idField.nullable().optional(),
  draftToken: z.string().min(1).max(200).nullable().optional(),
  // The personal contact link the draft was started from, kept so submitting later still names that contact.
  contactLinkId: idField.nullable().optional(),
  answers: z.record(z.string(), z.unknown()),
  // ID-number questions whose saved value must be dropped rather than carried over (a wrong one was just typed).
  clearStoredKeys: z.array(z.string().max(200)).max(500).optional(),
  // Questions that have a file arriving with this post (it is stored after the draft), so rules see them as answered.
  fileKeys: z.array(z.string().max(200)).max(500).optional(),
  // Set only by the server when a failed submit keeps what was typed: allowed even when the form does not offer saving.
  recovery: z.boolean().optional(),
});

export const createContactFormLinkSchema = z.object({ formId: idField, contactId: idField });

export const contactLinkRefSchema = z.object({ formId: idField, linkId: idField });

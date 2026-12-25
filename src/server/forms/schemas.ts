import { z } from "zod";
import { FormFieldType } from "@/generated/prisma/enums";
import { revealReasonSchema } from "@/lib/validation/reveal-reason-schema";
import { answerTypeSchema, rulesPatchSchema } from "./field-rules/rules-patch-schema";
import { choiceCountMessage } from "./choice-count-message";
import { MAPPING_TARGET_KEYS } from "./mapping-targets";
import { optionRowsSchema } from "./option-row-schema";
import { fieldSetupPatchSchema } from "./field-setup-patch-schema";
import { conditionInputSchema } from "./rules/condition-input-schema";

const FIELD_TYPES = Object.values(FormFieldType) as [FormFieldType, ...FormFieldType[]];
const MAPPING_KEYS = MAPPING_TARGET_KEYS as unknown as [string, ...string[]];
const text = (max: number) => z.string().trim().max(max);
// Oakcloud's label limit.
const LABEL_MAX = 1000;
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

export const addFormFieldSchema = z.object({
  formId: idField,
  type: z.enum(FIELD_TYPES),
  label: z.string().trim().min(1, "Give the question a label.").max(LABEL_MAX),
  // The question goes below this one; without it, at the end.
  afterFieldId: idField.optional(),
  isRequired: z.boolean().default(false),
  choices: choiceList.default([]),
  // A dropdown fed by a saved option list (Countries, SSIC, ...). It takes the list instead of typed choices.
  presetId: idField.optional(),
  // Set when the person chose "Dropdown from a list": a list is then required.
  fromList: z.boolean().optional(),
}).superRefine((value, ctx) => {
  const message = choiceCountMessage(value.type, value.choices);
  if (value.fromList && value.presetId === undefined) ctx.addIssue({ code: "custom", path: ["presetId"], message: "Choose a list." });
  if (message) ctx.addIssue({ code: "custom", path: ["choices"], message });
  if (value.presetId !== undefined && value.type !== "DROPDOWN") ctx.addIssue({ code: "custom", path: ["presetId"], message: "Only a dropdown can use a list." });
});

// Everything the question panel saves at once. mapTo and presetId are left out when unchanged; null clears them.
export const saveFormFieldSchema = z.object({
  formId: idField,
  fieldId: idField,
  // The question as the panel opened with it (questionVersion). Left out only by a caller with no page.
  seenVersion: z.string().max(64).optional(),
  // Empty only for a question that holds its content elsewhere (an information block, a page break, a hidden question);
  // the service checks that against the stored type.
  // Left out, the wording and the requirement stay as stored.
  label: z.string().trim().max(LABEL_MAX).optional(),
  isRequired: z.boolean().optional(),
  choices: choiceList.optional(),
  // Layout: the width (one of the six) and whether the question starts a new row. Left out, they stay as stored.
  layoutWidth: z.union([z.literal(25), z.literal(33), z.literal(50), z.literal(66), z.literal(75), z.literal(100)]).optional(),
  layoutBreakBefore: z.boolean().optional(),
  condition: conditionInputSchema.optional(),
  // Wording, hint, tooltip, behaviour, key, type and information-block changes: only what the person changed.
  setupPatch: fieldSetupPatchSchema.optional(),
  // Set when the person chose to replace an imported rule with the condition above.
  replaceRule: z.boolean().optional(),
  mapTo: z.enum(MAPPING_KEYS).nullable().optional(),
  presetId: idField.nullable().optional(),
  // The Rules tab: the answer type of a short text question, and the changed rules (null clears one).
  inputType: answerTypeSchema.optional(),
  rules: rulesPatchSchema.optional(),
  // The rows of the choice editor (the stored value of each is kept by its origin) and the choice display settings.
  options: optionRowsSchema.optional(),
  // The stored values of the choices as the panel opened with them, so a save from an out-of-date panel is refused.
  optionsOpenedWith: z.array(z.string().max(2000)).max(500).optional(),
  choiceSettings: z
    .object({
      layout: z.enum(["list", "buttons", "row"]).optional(),
      inlineRight: z.boolean().optional(),
      minSelected: z.number().int().min(0).max(500).nullable().optional(),
      allowCustom: z.boolean().optional(),
    })
    .strict()
    .optional(),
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

export const submissionRefSchema = z.object({ formId: idField, submissionId: idField });

export const revealResponseIdNumbersSchema = submissionRefSchema.extend({ reason: revealReasonSchema });

export const submissionUploadRefSchema = submissionRefSchema.extend({ uploadId: idField });

export const draftRefSchema = z.object({ formId: idField, draftId: idField });

export const draftUploadListSchema = draftRefSchema;

export const draftUploadRefSchema = draftRefSchema.extend({ uploadId: idField });

export const resolveAiWarningSchema = submissionRefSchema.extend({ reason: z.string().trim().min(1, "Say why this warning can be cleared.").max(2000) });

export const extendDraftSchema = draftRefSchema.extend({
  expiresOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a real date."),
  reason: z.string().trim().min(1, "Say why you are extending it.").max(500),
});

export const deleteDraftSchema = draftRefSchema.extend({
  reason: z.string().trim().min(1, "Say why you are deleting it.").max(500),
});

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
  // A page's Continue or Back: only these questions are replaced, the answers of every other question on the draft stay.
  onlyKeys: z.array(z.string().max(200)).max(500).optional(),
  // Set only by the server for a page's Continue or Back: the draft only carries answers to the next page (see carry-draft-expiry).
  carryOnly: z.boolean().optional(),
  // Set by the server when the person pressed Save and continue later: whatever the draft was, it is now a saved draft.
  saved: z.boolean().optional(),
  // An entry the person removed from a repeating section: the saved ID numbers of that section close the gap the same way.
  removedEntry: z.object({ startKey: z.string().min(1).max(200), index: z.number().int().min(0).max(49) }).optional(),
  idStamps: z.record(z.string().max(200), z.string().max(64)).optional(),
});

export const createContactFormLinkSchema = z.object({ formId: idField, contactId: idField });

export const contactLinkRefSchema = z.object({ formId: idField, linkId: idField });

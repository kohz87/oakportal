// The shape a staff save may send for a form's settings. Section-wise: every section and every key inside is
// optional, and a null removes a key (see mergeFormSettings). Unknown top-level keys are an error, and so are unknown keys
// inside a section. There is no template key: a template binding is written by the template service only.
import { z } from "zod";

export const formSettingsPatchSchema = z.strictObject({
  acceptingResponses: z.boolean().optional(),
  closesAt: z.iso.datetime({ offset: true }).nullable().optional(),
  saveAndContinue: z.boolean().optional(),
  completion: z
    .strictObject({
      reviewStep: z.boolean().optional(),
      reviewTitle: z.string().max(120).nullable().optional(),
      reviewIntro: z.string().max(1000).nullable().optional(),
      submitLabel: z.string().max(60).nullable().optional(),
      successTitle: z.string().max(120).nullable().optional(),
      successMessage: z.string().max(1000).nullable().optional(),
      showPdfActions: z.boolean().optional(),
    })
    .optional(),
  notifications: z
    .strictObject({
      completionRecipientEmails: z.array(z.email()).max(50).optional(),
      attachmentMode: z.enum(["attachments", "link_only"]).optional(),
      staffEmailEnabled: z.boolean().optional(),
    })
    .optional(),
  drafts: z
    .strictObject({
      enabled: z.boolean().optional(),
      autoDeleteDays: z.int().min(1).max(365).optional(),
    })
    .optional(),
  hideLogo: z.boolean().optional(),
  hideFooter: z.boolean().optional(),
  respondent: z
    .strictObject({
      nameFieldKeys: z.array(z.string().max(120)).max(5).optional(),
    })
    .optional(),
  fileNaming: z
    .strictObject({
      pdfTemplate: z.string().max(240).nullable().optional(),
    })
    .optional(),
  responseTable: z
    .strictObject({
      summaryFieldKeys: z.array(z.string()).optional(),
      columnOrder: z.array(z.string()).optional(),
      columnWidths: z.record(z.string(), z.number().min(120).max(900)).optional(),
    })
    .optional(),
  panelOpacity: z.int().min(0).max(100).optional(),
  headingColor: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .nullable()
    .optional(),
});

export type FormSettingsPatch = z.infer<typeof formSettingsPatchSchema>;

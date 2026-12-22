import { z } from "zod";
import { FormFieldType } from "@/generated/prisma/enums";
import { FORM_INPUT_TYPES } from "@/lib/forms/input-type";

// The question setup the builder saves. Only the names the person changed are sent, every name is optional, and an unknown
// name is refused. Lengths are the upper limits; the service (build-field-setup-data) checks the rest.
const FIELD_TYPES = Object.values(FormFieldType) as [FormFieldType, ...FormFieldType[]];
const TINT_IDS = ["red", "amber", "green", "blue", "violet", "grey"] as const;
const FAQ_STATES = ["collapsed", "expanded", "first_expanded"] as const;
const KEY_MESSAGE = "Use lower case letters, figures and underscores, up to 64 characters.";

const faqItem = z
  .object({ id: z.string().trim().min(1).max(64), header: z.string().max(1000), bodyHtml: z.string().max(10000) })
  .strict();

export const fieldSetupPatchSchema = z
  .object({
    subtext: z.string().max(20000).nullable().optional(),
    placeholder: z.string().max(2000).nullable().optional(),
    helpText: z.string().max(20000).nullable().optional(),
    hideLabel: z.boolean().optional(),
    isReadOnly: z.boolean().optional(),
    inputType: z.enum(FORM_INPUT_TYPES).nullable().optional(),
    defaultValue: z.string().max(2000).nullable().optional(),
    tooltipEnabled: z.boolean().optional(),
    tooltipMode: z.enum(["hover", "inline"]).optional(),
    showOnSummary: z.boolean().optional(),
    nameCheckMode: z.enum(["strict", "advisory"]).optional(),
    key: z.string().regex(/^[a-z0-9_]{1,64}$/, KEY_MESSAGE).optional(),
    type: z.enum(FIELD_TYPES).optional(),
    info: z
      .object({
        body: z.string().max(20000).optional(),
        url: z.string().max(2000).optional(),
        caption: z.string().max(500).optional(),
        showInPdf: z.boolean().optional(),
        inlineCard: z.boolean().optional(),
        bare: z.boolean().optional(),
        stopsProgress: z.boolean().optional(),
        tint: z.enum(TINT_IDS).nullable().optional(),
        faq: z
          .object({
            defaultState: z.enum(FAQ_STATES).optional(),
            search: z.boolean().optional(),
            mainToggle: z.boolean().optional(),
            mainExpanded: z.boolean().optional(),
          })
          .strict()
          .optional(),
        faqItems: z.array(faqItem).max(50).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export type FieldSetupPatch = z.infer<typeof fieldSetupPatchSchema>;

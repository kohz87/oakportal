import { z } from "zod";
import { findLibraryDocProblem } from "@/lib/templates/library/find-library-doc-problem";
import { sectionSettingsSchema } from "@/lib/templates/library/section-settings-schema";
import { strayLinksProblem } from "@/lib/templates/gone/stray-links-problem";
import { PARTIAL_NAME } from "@/lib/templates/placeholder-token";
import { findTemplateDocProblem } from "@/lib/templates/sections/find-template-doc-problem";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

export const TEMPLATE_CATEGORIES = ["RESOLUTION", "CONTRACT", "LETTER", "MINUTES", "NOTICE", "CERTIFICATE", "OTHER"] as const;
export const PARTIAL_CATEGORIES = ["AGREEMENT", "RESOLUTION", "OTHER"] as const;
export const PAGE_SIZES = ["A4", "LETTER"] as const;

const MAX_CONTENT_CHARS = 2_000_000;

// A tiptap document. Only the root shape is checked here; the renderer ignores unknown nodes. A template that has sections is checked
// in full (templateDocSchema); a section of the library cannot have any, because a section never sits inside another one.
const docSchema = z
  .looseObject({ type: z.literal("doc"), content: z.array(z.unknown()).optional() })
  .refine((doc) => JSON.stringify(doc).length <= MAX_CONTENT_CHARS, "The document is too large.")
  .transform((doc): TiptapNode => doc as TiptapNode);

const templateDocSchema = docSchema.superRefine((doc, ctx) => {
  const message = findTemplateDocProblem(doc) ?? strayLinksProblem(doc);
  if (message) ctx.addIssue({ code: "custom", message });
});

const partialDocSchema = docSchema.superRefine((doc, ctx) => {
  const message = findLibraryDocProblem(doc);
  if (message) ctx.addIssue({ code: "custom", message });
});

// Empty text becomes null; anything else is trimmed.
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => (value ? value : null));

export const templateInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
  description: optionalText(1000),
  category: z.enum(TEMPLATE_CATEGORIES),
  pageSize: z.enum(PAGE_SIZES),
  contentJson: templateDocSchema.optional(),
});

export const listTemplatesSchema = z.object({
  q: z.string().trim().max(200).optional(),
  category: z.enum(TEMPLATE_CATEGORIES).optional(),
});

export const partialInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Reference name is required")
    .max(100)
    .regex(PARTIAL_NAME, "Use letters, digits, dash or underscore, starting with a letter."),
  displayName: optionalText(200),
  description: optionalText(1000),
  category: z.enum(PARTIAL_CATEGORIES),
  // Left out keeps what is there; an empty heading takes it away.
  header: z.string().trim().max(200).optional(),
  settings: sectionSettingsSchema.optional(),
  contentJson: partialDocSchema.optional(),
});

export const pageMarginsSchema = z.object({
  top: z.coerce.number().min(0).max(80),
  right: z.coerce.number().min(0).max(80),
  bottom: z.coerce.number().min(0).max(80),
  left: z.coerce.number().min(0).max(80),
});

export const letterheadInputSchema = z.object({
  headerHtml: optionalText(20000),
  footerHtml: optionalText(20000),
  pageMargins: pageMarginsSchema,
  isEnabled: z.boolean(),
});

export const presetInputSchema = z.object({
  id: z.string().min(1).max(64).optional(),
  name: z.string().trim().min(1, "Name is required").max(100),
  templateIds: z.array(z.string().min(1).max(64)).max(200),
});

export type TemplateInput = z.output<typeof templateInputSchema>;
export type PartialInput = z.output<typeof partialInputSchema>;

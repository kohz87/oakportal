import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { resolutionListSchema } from "@/lib/templates/resolutions/resolution-list-schema";
import { documentSectionsSchema } from "@/lib/templates/sections/document-sections-schema";
import { loadGenerationCompanies } from "../load-generation-companies";
import { documentTemplate, type DocumentTemplate } from "../resolutions/document-template";
import { startGenerationBatchSchema } from "../schemas";
import { loadPickedTemplates } from "../sections/load-picked-templates";

// The document a pick on the page is made in: its company, its template at the version the page shows, with its resolutions and the sections added to it, which ask and list people too.
export const setupRefSchema = startGenerationBatchSchema.pick({ templateVersions: true }).extend({ companyId: z.string().min(1).max(64), templateId: z.string().min(1).max(64), resolutions: resolutionListSchema.optional(), sections: documentSectionsSchema.optional() });

// The template of that document with its resolutions in it, for somebody who may make documents from it for that company.
export async function loadSetupTemplate(ctx: Ctx, input: z.output<typeof setupRefSchema>): Promise<DocumentTemplate> {
  await requirePermission(ctx, "generation", "create");
  await requirePermission(ctx, "templates", "read");
  await requirePermission(ctx, "companies", "read");
  await loadGenerationCompanies(ctx, [input.companyId]);
  const { templates, partials } = await loadPickedTemplates(ctx, [input.templateId], input.templateVersions);
  const template = templates[0];
  if (!template) throw new ValidationError("This template cannot be used any more. Reload the page.");
  // What is wrong with a resolution is told where the document is read; a pick is not refused for it.
  return documentTemplate(ctx, { template, own: input.resolutions, sections: input.sections, master: {}, preset: template.resolutionPreset, partials }, () => {});
}

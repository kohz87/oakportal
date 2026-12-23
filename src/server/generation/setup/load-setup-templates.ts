import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadGenerationCompanies } from "../load-generation-companies";
import { startGenerationBatchSchema } from "../schemas";
import { loadPickedTemplates } from "../sections/load-picked-templates";

// The batch a pick on the page is made in: its company and its templates at the versions the page shows.
export const setupRefSchema = startGenerationBatchSchema.pick({ templateIds: true, templateVersions: true }).extend({ companyId: z.string().min(1).max(64) });

// Those templates, for somebody who may make documents from them for that company.
export async function loadSetupTemplates(ctx: Ctx, input: z.output<typeof setupRefSchema>) {
  await requirePermission(ctx, "generation", "create");
  await requirePermission(ctx, "templates", "read");
  await requirePermission(ctx, "companies", "read");
  await loadGenerationCompanies(ctx, [input.companyId]);
  return loadPickedTemplates(ctx, [...new Set(input.templateIds)], input.templateVersions);
}

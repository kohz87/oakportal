import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { listTemplates } from "@/server/templates/list-templates";
import { loadVariantChoices } from "./load-variant-choices";

export type AgreementFormOptions = {
  templates: { id: string; name: string; wordTemplate: boolean; wordFileMissing: boolean; wordNeeds?: string[] }[];
  variants: { id: string; label: string }[];
  relatedCompanies: { id: string; name: string }[];
  officers: { id: string; name: string; role: string }[];
};

// The choices for the new-agreement dialog: letter templates, services with a scope of work, the other companies that
// can be covered, and the current officers of the primary company who can represent it or sign.
export async function listAgreementFormOptions(ctx: Ctx, primaryCompanyId: string): Promise<AgreementFormOptions> {
  await requirePermission(ctx, "billing", "read");
  const scoped = getScopedDb(ctx);
  const [templates, variants, companies, officers] = await Promise.all([
    listTemplates(ctx, {}),
    loadVariantChoices(ctx),
    scoped.company.findMany({
      where: { deletedAt: null, id: { not: primaryCompanyId } },
      select: { id: true, name: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      take: 300,
    }),
    scoped.companyOfficer.findMany({
      where: { companyId: primaryCompanyId, isCurrent: true },
      select: { id: true, name: true, role: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    }),
  ]);
  return {
    templates: templates.map((template) => ({ id: template.id, name: template.name, wordTemplate: template.wordTemplate, wordFileMissing: template.wordFileMissing, wordNeeds: template.wordNeeds })),
    variants,
    relatedCompanies: companies,
    officers,
  };
}

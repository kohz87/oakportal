import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import { listTemplates } from "@/server/templates/list-templates";
import { defaultEngagementTemplateId } from "./default-engagement-template-id";
import { isEngagementLetterTemplate } from "./is-engagement-letter-template";
import { listOfficerChoices, type OfficerChoice } from "./list-officer-choices";
import { loadVariantChoices } from "./load-variant-choices";

export type AgreementFormOptions = {
  templates: { id: string; name: string; wordTemplate: boolean; wordFileMissing: boolean; wordFileState?: string | null; wordNeeds?: string[] }[];
  /** The template the form starts on (the master services agreement when there is one), or null when none can be used yet. */
  defaultTemplateId: string | null;
  variants: { id: string; label: string }[];
  relatedCompanies: { id: string; name: string }[];
  officers: OfficerChoice[];
  /** Whether this person may also choose somebody from the contacts. */
  canPickContacts: boolean;
  /** Whether this person may add an officer to the company (the link shown when there are none). */
  canAddOfficer: boolean;
};

// The choices for the new-agreement dialog: engagement-letter templates only (with the master services agreement chosen first), services with a scope of work, the other companies that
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
    listOfficerChoices(ctx, primaryCompanyId),
  ]);
  const letters = templates.filter((template) => template.isActive && isEngagementLetterTemplate(template));
  return {
    defaultTemplateId: defaultEngagementTemplateId(letters.map((template) => ({ id: template.id, name: template.name, usable: !template.wordFileMissing && !template.wordNeeds?.length }))),
    templates: letters.map((template) => ({ id: template.id, name: template.name, wordTemplate: template.wordTemplate, wordFileMissing: template.wordFileMissing, wordFileState: template.wordFileState, wordNeeds: template.wordNeeds })),
    variants,
    relatedCompanies: companies,
    officers,
    canPickContacts: await hasPermission(ctx, "contacts", "read"),
    canAddOfficer: await hasPermission(ctx, "companies", "create"),
  };
}

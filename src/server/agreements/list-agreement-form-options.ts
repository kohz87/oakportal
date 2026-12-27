import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import { formatOfficerRole } from "@/lib/templates/format-officer-role";
import { groupPartyRows } from "@/lib/templates/party/group-party-rows";
import { inOfficeWhere } from "@/server/companies/in-office-where";
import { listTemplates } from "@/server/templates/list-templates";
import { defaultEngagementTemplateId } from "./default-engagement-template-id";
import { isEngagementLetterTemplate } from "./is-engagement-letter-template";
import { loadVariantChoices } from "./load-variant-choices";

export type AgreementFormOptions = {
  templates: { id: string; name: string; wordTemplate: boolean; wordFileMissing: boolean; wordFileState?: string | null; wordNeeds?: string[] }[];
  /** The template the form starts on (the master services agreement when there is one), or null when none can be used yet. */
  defaultTemplateId: string | null;
  variants: { id: string; label: string }[];
  relatedCompanies: { id: string; name: string }[];
  /** The people in office, each once: id is the post they are chosen by (a director's before any other), role all their posts in words, key who they are among the contacts. */
  officers: { id: string; key: string; name: string; role: string }[];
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
  const [templates, variants, companies, posts] = await Promise.all([
    listTemplates(ctx, {}),
    loadVariantChoices(ctx),
    scoped.company.findMany({
      where: { deletedAt: null, id: { not: primaryCompanyId } },
      select: { id: true, name: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      take: 300,
    }),
    scoped.companyOfficer.findMany({
      where: { companyId: primaryCompanyId, ...inOfficeWhere() },
      select: { id: true, name: true, role: true, contactId: true, idNumberHash: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    }),
  ]);
  const letters = templates.filter((template) => template.isActive && isEngagementLetterTemplate(template));
  return {
    defaultTemplateId: defaultEngagementTemplateId(letters.map((template) => ({ id: template.id, name: template.name, usable: !template.wordFileMissing && !template.wordNeeds?.length }))),
    templates: letters.map((template) => ({ id: template.id, name: template.name, wordTemplate: template.wordTemplate, wordFileMissing: template.wordFileMissing, wordFileState: template.wordFileState, wordNeeds: template.wordNeeds })),
    variants,
    relatedCompanies: companies,
    officers: groupPartyRows(posts.map((post) => ({ ...post, source: "officers" as const }))).map(({ key, rows }) => {
      const held = [...rows].sort((a, b) => Number(b.role.includes("DIRECTOR")) - Number(a.role.includes("DIRECTOR")));
      return { id: held[0]!.id, key, name: held[0]!.name, role: [...new Set(held.map((post) => formatOfficerRole(post.role)))].join(", ") };
    }),
    canPickContacts: await hasPermission(ctx, "contacts", "read"),
    canAddOfficer: await hasPermission(ctx, "companies", "create"),
  };
}

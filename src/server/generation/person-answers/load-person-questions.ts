import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { formatOfficerRole } from "@/lib/templates/format-officer-role";
import { personSectionLabel } from "@/lib/templates/oak-doc/person-section-label";
import { partyRule } from "@/lib/templates/party/party-rule";
import type { Party } from "@/lib/templates/party/party-types";
import { SINGLE_PICKER_LABELS } from "@/lib/templates/party/single-picker-labels";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadCompanyParties } from "../people/load-company-parties";
import { MAX_BATCH_ITEMS } from "../schemas";
import { loadTemplatePersonFields } from "./load-template-person-fields";
import type { PersonQuestionSection } from "./person-question-types";

// What the Generate wizard asks about people: every list and single picker in the chosen templates, its questions, and who can be
// picked in each chosen company. A list with no one to offer (and no contact search) is left out for that company.
export async function loadPersonQuestions(ctx: Ctx, input: { templateIds: readonly string[]; companyIds: readonly string[] }): Promise<PersonQuestionSection[]> {
  await requirePermission(ctx, "templates", "read");
  await requirePermission(ctx, "companies", "read");
  const lists = await loadTemplatePersonFields(ctx, input.templateIds.slice(0, 20));
  const sections = new Map<string, PersonQuestionSection>();
  for (const list of lists) {
    for (const tag of [...list.pickTags, ...Object.keys(list.fields)]) {
      const rule = partyRule(tag);
      if (!rule) continue;
      const section = sections.get(tag) ?? { section: tag, label: list.labels[tag] ?? SINGLE_PICKER_LABELS[tag] ?? personSectionLabel(tag), rule, fields: [], companies: [], usedBy: [] };
      for (const field of list.fields[tag] ?? []) if (!section.fields.some((known) => known.key === field.key)) section.fields.push(field);
      if (!section.usedBy.some((use) => use.templateId === list.id)) section.usedBy.push({ templateId: list.id, sections: list.sectionsOf[tag] ?? null });
      sections.set(tag, section);
    }
  }
  if (sections.size === 0) return [];
  const ids = input.companyIds.slice(0, MAX_BATCH_ITEMS);
  const live = await getScopedDb(ctx).company.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true } });
  for (const companyId of ids) {
    if (!live.some((row) => row.id === companyId)) continue;
    const listed = await loadCompanyParties(ctx, companyId);
    for (const section of sections.values()) {
      const { rule } = section;
      // A company cannot hold a director's or officer's post in these lists.
      const officersOnly = rule.sources.length === 1 && rule.sources[0] === "officers";
      const offered = (source: "officers" | "shareholders"): Party[] =>
        rule.sources.includes(source)
          ? listed[source]
              .filter((party) => source !== "officers" || rule.officerRoles.length === 0 || party.roles.some((role) => rule.officerRoles.includes(role)))
              .filter((party) => !officersOnly || !party.corporate)
              .map((party) => ({ ...party, roles: party.roles.map(formatOfficerRole) }))
          : [];
      const officers = offered("officers");
      const shareholders = offered("shareholders");
      if (!rule.sources.includes("contacts") && officers.length + shareholders.length === 0) continue;
      section.companies.push({ companyId, companyName: listed.companyName, officers, shareholders });
    }
  }
  return [...sections.values()].filter((section) => section.companies.length > 0);
}

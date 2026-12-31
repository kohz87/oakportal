import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { personSectionLabel } from "@/lib/templates/oak-doc/person-section-label";
import { offeredParties } from "@/lib/templates/party/offered-parties";
import type { PartialMap } from "@/lib/templates/render-types";
import { partyRule } from "@/lib/templates/party/party-rule";
import { SINGLE_PICKER_LABELS } from "@/lib/templates/party/single-picker-labels";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadCompanyParties } from "../people/load-company-parties";
import { MAX_BATCH_ITEMS } from "../schemas";
import { loadTemplatePersonFields, type PeopleTemplate } from "./load-template-person-fields";
import type { PersonQuestionSection } from "./person-question-types";
import { withFields } from "./with-fields";

// What the Generate wizard asks about people: every list and single picker in the chosen templates, its questions, and who can be
// picked in each chosen company. A single picker with no one to offer (and no contact search) is left out
// for that company; a list is not, since anybody can be added to it by hand.
// templates: those of a batch as its documents have them, with their resolutions; else the templates as they are stored.
export async function loadPersonQuestions(ctx: Ctx, input: { templateIds: readonly string[]; companyIds: readonly string[]; templates?: readonly PeopleTemplate[]; partials?: PartialMap }): Promise<PersonQuestionSection[]> {
  await requirePermission(ctx, "templates", "read");
  await requirePermission(ctx, "companies", "read");
  const lists = await loadTemplatePersonFields(ctx, [...new Set(input.templateIds)].slice(0, 20), input);
  const sections = new Map<string, PersonQuestionSection>();
  for (const list of lists) {
    for (const tag of [...list.pickTags, ...Object.keys(list.fields)]) {
      const rule = partyRule(tag);
      if (!rule) continue;
      const section = sections.get(tag) ?? { section: tag, label: list.labels[tag] ?? SINGLE_PICKER_LABELS[tag] ?? personSectionLabel(tag), rule, fields: [], companies: [], usedBy: [] };
      const asked = list.fields[tag] ?? [];
      section.fields = withFields(section.fields, asked);
      const used = list.sectionsOf[tag] ?? null;
      const known = section.usedBy.findIndex((use) => use.templateId === list.id);
      if (known < 0) section.usedBy.push({ templateId: list.id, sections: used, fields: asked });
      // Another company's document of the same template has other resolutions, so its list may stand in other sections and ask more.
      else {
        const { sections: before, fields } = section.usedBy[known]!;
        section.usedBy[known] = { templateId: list.id, sections: used && before ? [...new Set([...before, ...used])] : before, fields: withFields(fields, asked) };
      }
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
      const officers = offeredParties(rule, "officers", listed.officers);
      const shareholders = offeredParties(rule, "shareholders", listed.shareholders);
      if (rule.single && !rule.sources.includes("contacts") && officers.length + shareholders.length === 0) continue;
      section.companies.push({ companyId, companyName: listed.companyName, officers, shareholders });
    }
  }
  return [...sections.values()].filter((section) => section.companies.length > 0);
}

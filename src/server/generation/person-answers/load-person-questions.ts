import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { personKeys } from "@/lib/templates/oak-doc/person-keys";
import { personSectionLabel } from "@/lib/templates/oak-doc/person-section-label";
import { requirePermission } from "@/lib/permissions/require-permission";
import { MAX_BATCH_ITEMS } from "../schemas";
import { loadCompanyPersonItems } from "./load-company-person-items";
import { loadTemplatePersonFields } from "./load-template-person-fields";
import type { PersonQuestionSection } from "./person-question-types";

const MAX_COMPANIES = MAX_BATCH_ITEMS;

// What the Generate wizard asks about each person: for every section of people in the chosen Word templates that has per-person questions,
// the questions and each chosen company's people in it. Sections no company has anyone in are left out (nobody to answer for).
export async function loadPersonQuestions(ctx: Ctx, input: { templateIds: readonly string[]; companyIds: readonly string[] }): Promise<PersonQuestionSection[]> {
  await requirePermission(ctx, "templates", "read");
  await requirePermission(ctx, "companies", "read");
  const lists = await loadTemplatePersonFields(ctx, input.templateIds.slice(0, 20));
  const fieldsBySection = new Map<string, PersonQuestionSection["fields"]>();
  for (const list of lists) {
    for (const [section, fields] of Object.entries(list.fields)) {
      const merged = fieldsBySection.get(section) ?? [];
      for (const field of fields) if (!merged.some((known) => known.key === field.key)) merged.push(field);
      fieldsBySection.set(section, merged);
    }
  }
  if (fieldsBySection.size === 0) return [];
  const sections = [...fieldsBySection.keys()];
  const companyRows = await getScopedDb(ctx).company.findMany({ where: { id: { in: input.companyIds.slice(0, MAX_COMPANIES) }, deletedAt: null }, select: { id: true } });
  const result: PersonQuestionSection[] = sections.map((section) => ({ section, label: personSectionLabel(section), fields: fieldsBySection.get(section) ?? [], companies: [] }));
  for (const id of input.companyIds.slice(0, MAX_COMPANIES)) {
    if (!companyRows.some((row) => row.id === id)) continue;
    const { items, companyName } = await loadCompanyPersonItems(ctx, { companyId: id, documentId: "", sections });
    for (const entry of result) {
      const people = items[entry.section] ?? [];
      if (people.length === 0) continue;
      const names = people.map((item) => item.person ?? "");
      const keys = personKeys(names);
      entry.companies.push({ companyId: id, companyName, people: names.map((name, index) => ({ key: keys[index] ?? name, name })) });
    }
  }
  return result.filter((entry) => entry.companies.length > 0);
}

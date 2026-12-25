import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { personFieldsBySection } from "@/lib/templates/oak-doc/person-fields-by-section";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { partialMap } from "@/lib/templates/partial-map";
import type { PartialMap } from "@/lib/templates/render-types";
import { docPeople } from "@/lib/templates/repeats/doc-people";
import { listSections } from "@/lib/templates/sections/list-sections";
import type { OakDocPersonField } from "@/lib/templates/oak-doc/person-field-types";
import { readPersonFieldDefinitions } from "@/lib/templates/oak-doc/read-person-field-definitions";
import { scanOakDocFile } from "@/lib/templates/oak-doc/scan-oak-doc-file";
import { pickTagsOf } from "@/lib/templates/party/pick-tags-of";
import { loadPartials } from "../load-partials";
import { readWordTemplateFileState } from "@/server/templates/read-word-template-file-state";

export type PeopleTemplate = { id: string; contentJson: unknown; placeholders: unknown };

export type TemplatePeople = {
  id: string;
  // The per-person questions, by section of people.
  fields: Record<string, OakDocPersonField[]>;
  // The lists and single pickers the file asks people for.
  pickTags: string[];
  // The names the template gives its lists (Oakcloud's "repeaterName" entries), by tag.
  labels: Record<string, string>;
  // The sections that use each list, by tag: a list whose sections are all off for a company is not asked there. A Word template's lists are
  // always used, so it has none here.
  sectionsOf: Record<string, string[]>;
};

// What each template asks about people: a Word template by its file and stored field list, an Oakportal template by its repeated sections. A
// Word template whose file cannot be read asks nothing.
// given: these templates as the documents of a batch have them, read already.
export async function loadTemplatePersonFields(ctx: Ctx, templateIds: readonly string[], given: { templates?: readonly PeopleTemplate[]; partials?: PartialMap } = {}): Promise<TemplatePeople[]> {
  const rows = given.templates?.filter(({ id }) => templateIds.includes(id)) ?? await getScopedDb(ctx).documentTemplate.findMany({
    where: { id: { in: [...templateIds] }, deletedAt: null },
    select: { id: true, contentJson: true, placeholders: true },
  });
  const partials = given.partials ?? partialMap(rows.some((row) => !isOakDocTemplate(row.contentJson)) ? await loadPartials(ctx) : []);
  const lists: TemplatePeople[] = [];
  for (const row of rows) {
    if (!isOakDocTemplate(row.contentJson)) {
      const people = isTiptapNode(row.contentJson) ? docPeople(listSections(row.contentJson), partials, row.placeholders) : null;
      if (people && people.pickTags.length > 0) lists.push({ id: row.id, ...people });
      continue;
    }
    const file = await readWordTemplateFileState(row.contentJson);
    const scan = file.state === "ready" ? await scanOakDocFile(file.bytes).catch(() => null) : null;
    if (!scan) continue;
    const pickTags = pickTagsOf(scan.controlTags);
    if (scan.personFields.length === 0 && pickTags.length === 0) continue;
    const labels: Record<string, string> = {};
    for (const entry of Array.isArray(row.placeholders) ? row.placeholders : []) {
      const record = entry as { fieldKind?: unknown; key?: unknown; label?: unknown } | null;
      if (record?.fieldKind === "repeaterName" && typeof record.key === "string" && typeof record.label === "string" && record.label.trim()) labels[record.key] = record.label.trim();
    }
    lists.push({ id: row.id, fields: personFieldsBySection(scan.personFields, readPersonFieldDefinitions(row.placeholders)), pickTags, labels, sectionsOf: {} });
  }
  return lists;
}

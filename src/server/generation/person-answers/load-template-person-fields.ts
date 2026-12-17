import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { personFieldsBySection } from "@/lib/templates/oak-doc/person-fields-by-section";
import type { OakDocPersonField } from "@/lib/templates/oak-doc/person-field-types";
import { readPersonFieldDefinitions } from "@/lib/templates/oak-doc/read-person-field-definitions";
import { scanOakDocFile } from "@/lib/templates/oak-doc/scan-oak-doc-file";
import { pickTagsOf } from "@/lib/templates/party/pick-tags-of";
import { readWordTemplateFileState } from "@/server/templates/read-word-template-file-state";

export type TemplatePeople = {
  id: string;
  // The per-person questions, by section of people.
  fields: Record<string, OakDocPersonField[]>;
  // The lists and single pickers the file asks people for.
  pickTags: string[];
  // The names the template gives its lists (Oakcloud's "repeaterName" entries), by tag.
  labels: Record<string, string>;
};

// What each Word template asks about people, read from its file and named by its stored field list. A template that is not a Word
// template, or whose file cannot be read, asks nothing.
export async function loadTemplatePersonFields(ctx: Ctx, templateIds: readonly string[]): Promise<TemplatePeople[]> {
  const rows = await getScopedDb(ctx).documentTemplate.findMany({
    where: { id: { in: [...templateIds] }, deletedAt: null },
    select: { id: true, contentJson: true, placeholders: true },
  });
  const lists: TemplatePeople[] = [];
  for (const row of rows) {
    if (!isOakDocTemplate(row.contentJson)) continue;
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
    lists.push({ id: row.id, fields: personFieldsBySection(scan.personFields, readPersonFieldDefinitions(row.placeholders)), pickTags, labels });
  }
  return lists;
}

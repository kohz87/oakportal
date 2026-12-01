import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { personFieldsBySection } from "@/lib/templates/oak-doc/person-fields-by-section";
import type { OakDocPersonField } from "@/lib/templates/oak-doc/person-field-types";
import { readPersonFieldDefinitions } from "@/lib/templates/oak-doc/read-person-field-definitions";
import { scanOakDocFile } from "@/lib/templates/oak-doc/scan-oak-doc-file";
import { readWordTemplateFileState } from "@/server/templates/read-word-template-file-state";

// The per-person questions of each Word template (by section of people), read from its file and named by its stored field list.
// A template that is not a Word template, or whose file cannot be read, asks none.
export async function loadTemplatePersonFields(ctx: Ctx, templateIds: readonly string[]): Promise<{ id: string; fields: Record<string, OakDocPersonField[]> }[]> {
  const rows = await getScopedDb(ctx).documentTemplate.findMany({
    where: { id: { in: [...templateIds] }, deletedAt: null },
    select: { id: true, contentJson: true, placeholders: true },
  });
  const lists: { id: string; fields: Record<string, OakDocPersonField[]> }[] = [];
  for (const row of rows) {
    if (!isOakDocTemplate(row.contentJson)) continue;
    const file = await readWordTemplateFileState(row.contentJson);
    const scan = file.state === "ready" ? await scanOakDocFile(file.bytes).catch(() => null) : null;
    if (scan && scan.personFields.length > 0) lists.push({ id: row.id, fields: personFieldsBySection(scan.personFields, readPersonFieldDefinitions(row.placeholders)) });
  }
  return lists;
}

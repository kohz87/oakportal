import type { Ctx } from "@/lib/ctx/types";
import { isRecord } from "@/lib/db/is-record";
import { getScopedDb } from "@/lib/db/scoped";
import { conversionDetailsSchema, type ConversionReport } from "@/lib/templates/oak-doc/to-tiptap/conversion-report-schema";

// The report of the conversion a template's text came from: its own, or for a copy the one of the template it was copied from, however
// many copies back. Null when no Word template is behind it.
export async function findConversionReport(ctx: Ctx, templateId: string): Promise<ConversionReport | null> {
  const seen = new Set<string>();
  for (let id: unknown = templateId; typeof id === "string" && !seen.has(id); ) {
    seen.add(id);
    const row = await getScopedDb(ctx).documentTemplateVersion.findFirst({ where: { templateId: id, reason: { in: ["converted", "duplicated"] } }, orderBy: { version: "asc" }, select: { reason: true, details: true } });
    if (row?.reason === "converted") return conversionDetailsSchema.safeParse(row.details).data?.report ?? null;
    id = isRecord(row?.details) ? row.details.sourceTemplateId : null;
  }
  return null;
}

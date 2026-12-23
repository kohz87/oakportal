import type { DocumentTemplate } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { isRecord } from "../../../src/lib/db/is-record";
import { getScopedDb } from "../../../src/lib/db/scoped";
import { conversionDetailsSchema, type ConversionDetails } from "../../../src/lib/templates/oak-doc/to-tiptap/conversion-report-schema";
import { readOakDocMetadata } from "../../../src/lib/templates/oak-doc/read-oak-doc-metadata";

// details is null when what was kept with the version can't be read any more.
export type NewestVersion = { id: string; inBin: boolean; details: ConversionDetails | null };

// The newest Oakportal version made from the Word file a template has now, one in the recycle bin too: binning it was somebody's answer. Null when there is none.
export async function newestVersionOf(ctx: Ctx, word: DocumentTemplate): Promise<NewestVersion | null> {
  const sha256 = readOakDocMetadata(word.contentJson)?.sha256;
  const db = getScopedDb(ctx);
  const rows = await db.documentTemplateVersion.findMany({
    where: { reason: "converted", details: { path: ["sourceTemplateId"], equals: word.id } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { templateId: true, details: true },
  });
  const row = rows.find(({ details }) => isRecord(details) && details.sourceSha256 === sha256);
  if (!row) return null;
  const made = await db.documentTemplate.findFirstOrThrow({ where: { id: row.templateId }, select: { deletedAt: true } });
  return { id: row.templateId, inBin: made.deletedAt !== null, details: conversionDetailsSchema.safeParse(row.details).data ?? null };
}

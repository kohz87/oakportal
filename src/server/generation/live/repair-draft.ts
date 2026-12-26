import type { ScopedTx } from "@/lib/db/scoped-types";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { repairOldConversion } from "@/lib/templates/old-conversion/repair-old-conversion";
import { repairOldLive } from "@/lib/templates/old-conversion/repair-old-live";
import { cameFromOldConverter } from "@/server/templates/convert-word/came-from-old-converter";
import { oldConverterSections } from "@/server/templates/convert-word/old-converter-sections";

// The text of a document without the mistakes of an old conversion, its library sections with it; the same object when it has none. A document is made and a draft is read by this one, so a new one never has to be
// repaired when it opens. Of a template written here only a section can have brought the mistake: it is repaired when such a section is kept, and nothing written here says a date in that way, which would be meant.
export async function repairDraft(db: Pick<ScopedTx, "documentTemplate" | "documentTemplateVersion" | "templatePartial" | "templatePartialVersion">, templateId: string | null, live: LiveDocument): Promise<LiveDocument> {
  const mended = repairOldLive(live);
  if (mended === live) return live;
  if (await cameFromOldConverter(db, templateId)) return mended;
  const old = await oldConverterSections(db);
  if (old.size === 0) return live;
  const [template, sections, versions] = await Promise.all([
    db.documentTemplate.findFirst({ where: { id: templateId! }, select: { contentJson: true } }),
    db.templatePartial.findMany({ where: { id: { notIn: [...old] } }, select: { contentJson: true } }),
    db.templatePartialVersion.findMany({ where: { partialId: { in: [...old] } }, select: { contentJson: true } }),
  ]);
  const hasMistake = (text: unknown) => repairOldConversion(text) !== text;
  const isMeant = hasMistake(template?.contentJson) || sections.some((one) => hasMistake(one.contentJson));
  return !isMeant && versions.some((one) => hasMistake(one.contentJson)) ? mended : live;
}

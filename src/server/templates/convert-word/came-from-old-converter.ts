import { isRecord } from "@/lib/db/is-record";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { composedFromSchema } from "@/lib/templates/sections/composed-from";

// The first converter that wrote a date in parts, and the letters of a resolution, as Word has them (converter-version.ts).
const FIRST_RIGHT_CONVERTER = 10;

// Whether the text of a template can have the mistakes of the first conversions from Word (repair-old-conversion.ts). Its history says so for certain: an older converter made it, or it was copied or put together
// from one that such a converter made. A template whose history says otherwise was written here, and what it says is meant. Without any history (the template is gone) it can not be told, so its text decides.
export async function cameFromOldConverter(db: Pick<ScopedTx, "documentTemplateVersion">, templateId: string | null, seen: readonly string[] = []): Promise<boolean> {
  if (templateId === null) return true;
  if (seen.includes(templateId)) return false;
  const versions = await db.documentTemplateVersion.findMany({ where: { templateId }, orderBy: { version: "asc" }, take: 1, select: { reason: true, details: true } });
  const [first] = versions;
  if (!first) return true;
  const details = isRecord(first.details) ? first.details : {};
  if (first.reason === "converted") return typeof details.converter !== "number" || details.converter < FIRST_RIGHT_CONVERTER;
  const sources = first.reason === "composed" ? (composedFromSchema.safeParse(first.details).data?.sources.map((source) => source.templateId) ?? []) : first.reason === "duplicated" && typeof details.sourceTemplateId === "string" ? [details.sourceTemplateId] : [];
  for (const source of sources) if (await cameFromOldConverter(db, source, [...seen, templateId])) return true;
  return false;
}

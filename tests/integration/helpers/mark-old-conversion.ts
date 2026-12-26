import { db } from "@/lib/db/client";

// Gives a template of a test the history of one an older converter made (converter-version.ts), as old installs have it.
export async function markOldConversion(templateId: string, converter: number | null = 2): Promise<void> {
  await db.documentTemplateVersion.updateMany({ where: { templateId, version: 1 }, data: { reason: "converted", details: { ...(converter === null ? {} : { converter }), sourceTemplateId: "zz-word" } } });
}

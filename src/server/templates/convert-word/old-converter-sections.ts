import type { ScopedTx } from "@/lib/db/scoped-types";
import { cameFromOldConverter } from "./came-from-old-converter";

// The library sections, by id, whose words were taken out of a template that an older converter made, so that they can have its mistakes too (repair-old-conversion.ts). The version of a template that
// made its section one of the library is the first that names it. A section written here is not among them, nor one whose template is gone for good: what they say is meant.
export async function oldConverterSections(db: Pick<ScopedTx, "documentTemplateVersion">): Promise<Set<string>> {
  const idsOf = (clauses: unknown): string[] => (Array.isArray(clauses) ? clauses.flatMap((one: { partialId?: unknown } | null) => (typeof one?.partialId === "string" ? [one.partialId] : [])) : []);
  const found = new Set<string>();
  const shared = await db.documentTemplateVersion.findMany({ where: { reason: "shared" }, select: { templateId: true, version: true, clauseVersions: true } });
  for (const { templateId, version, clauseVersions } of shared) {
    if (!(await cameFromOldConverter(db, templateId))) continue;
    const before = await db.documentTemplateVersion.findFirst({ where: { templateId, version: version - 1 }, select: { clauseVersions: true } });
    const known = idsOf(before?.clauseVersions);
    for (const id of idsOf(clauseVersions)) if (!known.includes(id)) found.add(id);
  }
  return found;
}

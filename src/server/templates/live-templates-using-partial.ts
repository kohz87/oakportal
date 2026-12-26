import type { ScopedTx } from "@/lib/db/scoped-types";
import { sectionLinks } from "@/lib/templates/clear/section-links";

// The live (not in the recycle bin) templates that print the section: their text names it, or names a section that does, or it is one of their standard resolutions. Give the
// caller's transaction, or the scoped client outside one.
export async function liveTemplatesUsingPartial(db: Pick<ScopedTx, "documentTemplate" | "templatePartial">, key: string): Promise<{ id: string; name: string }[]> {
  const sections = await db.templatePartial.findMany({ where: { deletedAt: null }, select: { id: true, name: true, contentJson: true, content: true } });
  const wanted = sections.find((one) => one.name === key)?.id;
  if (wanted === undefined) return [];
  const links = sectionLinks(sections);
  const rows = await db.documentTemplate.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" }, select: { id: true, name: true, contentJson: true, content: true, resolutionPreset: true } });
  return rows.filter((row) => links(row.contentJson, row.resolutionPreset, row.content).includes(wanted)).map(({ id, name }) => ({ id, name }));
}

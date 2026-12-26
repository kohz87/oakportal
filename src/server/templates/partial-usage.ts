import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { sectionLinks } from "@/lib/templates/clear/section-links";

const PAGE_SIZE = 100;

// How many live templates print each section, by its reference name: named by the template or by another section it prints, or one of its standard resolutions. evenBinned: the
// templates and sections in the recycle bin count too, for what is asked before one is removed for good. Templates are read a page at a time (by id), so the whole set of
// template bodies is never held in memory at once.
export async function partialUsageCounts(ctx: Ctx, evenBinned = false): Promise<Map<string, number>> {
  const scoped = getScopedDb(ctx);
  const live = evenBinned ? {} : { deletedAt: null };
  const sections = await scoped.templatePartial.findMany({ where: live, select: { id: true, name: true, contentJson: true, content: true } });
  const nameOf = new Map(sections.map((one) => [one.id, one.name]));
  const links = sectionLinks(sections);
  const counts = new Map<string, number>();
  let after: string | null = null;
  for (;;) {
    const page: { id: string; contentJson: unknown; content: string; resolutionPreset: unknown }[] = await scoped.documentTemplate.findMany({
      where: { ...live, ...(after ? { id: { gt: after } } : {}) },
      orderBy: { id: "asc" },
      take: PAGE_SIZE,
      select: { id: true, contentJson: true, content: true, resolutionPreset: true },
    });
    for (const template of page) {
      for (const id of links(template.contentJson, template.resolutionPreset, template.content)) counts.set(nameOf.get(id)!, (counts.get(nameOf.get(id)!) ?? 0) + 1);
    }
    if (page.length < PAGE_SIZE) return counts;
    after = page[page.length - 1].id;
  }
}

import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import { sectionLinks } from "@/lib/templates/clear/section-links";

// templates is empty for someone who may not read templates, and services for someone who may not read the catalogue; count and serviceCount are how many there are all the same.
export type SectionUsers = { count: number; templates: { id: string; name: string }[]; serviceCount: number; services: string[] };

const PAGE_SIZE = 100;

// Where each live section is used, by its id: the live templates that print it (in their text, inside another section, or as a standard resolution) and the services that
// have it as their scope of work, by name. A section used nowhere is not in it. Templates are read a page at a time, so their bodies are never all held at once.
export async function listSectionUsers(ctx: Ctx): Promise<Map<string, SectionUsers>> {
  await requirePermission(ctx, "partials", "read");
  const scoped = getScopedDb(ctx);
  const [sections, services, mayName, mayNameServices] = await Promise.all([
    scoped.templatePartial.findMany({ where: { deletedAt: null }, select: { id: true, name: true, contentJson: true, content: true } }),
    scoped.serviceVariant.findMany({ where: { deletedAt: null, sowPartialId: { not: null } }, orderBy: { name: "asc" }, select: { name: true, sowPartialId: true } }),
    hasPermission(ctx, "templates", "read"),
    hasPermission(ctx, "catalog", "read"),
  ]);
  const links = sectionLinks(sections);
  const users = new Map<string, SectionUsers>();
  const of = (id: string) => {
    if (!users.has(id)) users.set(id, { count: 0, templates: [], serviceCount: 0, services: [] });
    return users.get(id)!;
  };
  for (const { name, sowPartialId } of services) {
    if (!sections.some((one) => one.id === sowPartialId)) continue;
    of(sowPartialId!).serviceCount += 1;
    if (mayNameServices) of(sowPartialId!).services.push(name);
  }
  for (let after: string | null = null; ; ) {
    const page: { id: string; name: string; contentJson: unknown; content: string; resolutionPreset: unknown }[] = await scoped.documentTemplate.findMany({
      where: { deletedAt: null, ...(after ? { id: { gt: after } } : {}) },
      orderBy: { id: "asc" },
      take: PAGE_SIZE,
      select: { id: true, name: true, contentJson: true, content: true, resolutionPreset: true },
    });
    for (const { id, name, contentJson, content, resolutionPreset } of page) {
      for (const section of links(contentJson, resolutionPreset, content)) {
        of(section).count += 1;
        if (mayName) of(section).templates.push({ id, name });
      }
    }
    if (page.length < PAGE_SIZE) break;
    after = page.at(-1)!.id;
  }
  for (const { templates } of users.values()) templates.sort((a, b) => a.name.localeCompare(b.name));
  return users;
}

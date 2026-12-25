import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listNeededKeys } from "@/server/generation/list-needed-keys";

// What the step editors offer: the active templates (with the keys each needs, so the mapping table can list them) and the live pipelines
// that have a published version. A list the viewer may not read is empty (read on templates, and on pipelines).
export async function listStepChoices(ctx: Ctx): Promise<{
  templates: { id: string; name: string; keys: string[]; withText: string[] | null }[];
  pipelines: { id: string; name: string }[];
}> {
  const [canTemplates, canPipelines] = await Promise.all([hasPermission(ctx, "templates", "read"), hasPermission(ctx, "pipelines", "read")]);
  const scoped = getScopedDb(ctx);
  const templates = !canTemplates ? [] : await scoped.documentTemplate.findMany({
    where: { deletedAt: null, isActive: true },
    orderBy: { name: "asc" },
    take: 200,
    select: { id: true, name: true },
  });
  const pipelines = !canPipelines ? [] : await scoped.taskPipeline.findMany({
    where: { deletedAt: null, versions: { some: { publishedAt: { not: null } } } },
    orderBy: { name: "asc" },
    take: 200,
    select: { id: true, name: true },
  });
  const needed = await listNeededKeys(ctx, templates.map((template) => template.id));
  return {
    templates: templates.map((template) => ({ id: template.id, name: template.name, ...(needed.get(template.id) ?? { keys: [], withText: null }) })),
    pipelines,
  };
}

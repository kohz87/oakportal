import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { createPartial } from "../../../src/server/templates/create-partial";
import { createTemplate } from "../../../src/server/templates/create-template";
import { PARTIAL_SEEDS, TEMPLATE_SEEDS } from "./template-seed-data";

// Creates the seeded partials, then the templates (a template can refer to a partial). Skips ones already there by name.
// Returns the template ids by name.
export async function seedTemplates(db: PrismaClient, workspaceId: string, ctx: Ctx): Promise<Map<string, string>> {
  for (const partial of PARTIAL_SEEDS) {
    const existing = await db.templatePartial.findFirst({ where: { workspaceId, name: partial.name, deletedAt: null } });
    if (existing) continue;
    await createPartial(ctx, { name: partial.name, displayName: partial.displayName, description: partial.description, category: partial.category, contentJson: partial.doc });
  }
  const ids = new Map<string, string>();
  for (const template of TEMPLATE_SEEDS) {
    const existing = await db.documentTemplate.findFirst({ where: { workspaceId, name: template.name, deletedAt: null } });
    if (existing) {
      ids.set(template.name, existing.id);
      continue;
    }
    const created = await createTemplate(ctx, { name: template.name, description: template.description, category: template.category, pageSize: "A4", contentJson: template.doc });
    ids.set(template.name, created.value.id);
  }
  return ids;
}

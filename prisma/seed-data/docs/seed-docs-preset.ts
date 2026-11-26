import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { savePreset } from "../../../src/server/templates/save-preset";
import { PRESET_SEED } from "./template-seed-data";

// One preset over the seeded templates. Skipped when a preset with that name exists.
export async function seedPreset(db: PrismaClient, workspaceId: string, ctx: Ctx, templateIds: ReadonlyMap<string, string>): Promise<void> {
  const existing = await db.documentTemplatePreset.findFirst({ where: { workspaceId, name: PRESET_SEED.name } });
  if (existing) return;
  const ids = PRESET_SEED.templateNames.map((name) => {
    const id = templateIds.get(name);
    if (!id) throw new Error("Seed bug: template " + name + " is missing");
    return id;
  });
  await savePreset(ctx, { name: PRESET_SEED.name, templateIds: ids });
}

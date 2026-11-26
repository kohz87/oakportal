import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { seedClientOnboarding } from "./seed-client-onboarding";
import { seedDirectorUpdate } from "./seed-director-update";
import { seedNationalityPreset } from "./seed-forms-preset";

// Two made-up forms for the oaktree workspace, with a few responses and one saved draft. Runs through the real
// services as the signed-in Admin (ctx). Safe to rerun: skipped once the "client-onboarding" slug exists.
export async function seedForms(db: PrismaClient, workspaceId: string, ctx: Ctx): Promise<void> {
  const existing = await db.form.findFirst({ where: { workspaceId, slug: "client-onboarding" }, select: { id: true } });
  if (existing) return;
  const presetId = await seedNationalityPreset(ctx);
  await seedClientOnboarding(ctx, presetId);
  await seedDirectorUpdate(ctx);
}

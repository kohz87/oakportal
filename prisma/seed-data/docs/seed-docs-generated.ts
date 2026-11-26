import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { finaliseGeneratedDocument } from "../../../src/server/generation/finalise-generated-document";
import { generateBatchItem } from "../../../src/server/generation/generate-batch-item";
import { startGenerationBatch } from "../../../src/server/generation/start-generation-batch";
import { GENERATION_UENS, MASTER_VALUES } from "./template-seed-data";

const KEEP_AS_DRAFT = { uen: "201733306W", template: "Notice of annual general meeting" };

// Generates the three templates for each seeded company through the real batch services (headless Chromium renders
// the PDFs), then finalises them, which files a copy of each PDF in the vault. One draft is left unfinalised.
// A company that already has generated documents is skipped, so a second run adds nothing.
export async function seedGenerated(db: PrismaClient, workspaceId: string, ctx: Ctx, templateIds: ReadonlyMap<string, string>): Promise<void> {
  for (const uen of GENERATION_UENS) {
    const company = await db.company.findFirst({ where: { workspaceId, uen, deletedAt: null }, select: { id: true } });
    if (!company) throw new Error("Seed bug: company " + uen + " is missing; seed the companies first");
    if ((await db.generatedDocument.count({ where: { workspaceId, companyId: company.id } })) > 0) continue;
    const started = await startGenerationBatch(ctx, {
      templateIds: [...templateIds.values()],
      companyIds: [company.id],
      masterValues: MASTER_VALUES,
    });
    for (const item of started.items) {
      const result = await generateBatchItem(ctx, { batchId: started.batchId, itemId: item.itemId });
      if (result.status !== "GENERATED") throw new Error("Seed: could not generate " + item.title + ": " + result.message);
      if (uen === KEEP_AS_DRAFT.uen && item.templateName === KEEP_AS_DRAFT.template) continue;
      await finaliseGeneratedDocument(ctx, { documentId: item.documentId });
    }
  }
}

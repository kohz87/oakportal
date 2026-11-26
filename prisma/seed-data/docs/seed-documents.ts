import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { seedExtraDocuments } from "./seed-docs-extras";
import { seedGenerated } from "./seed-docs-generated";
import { seedLetterhead } from "./seed-docs-letterhead";
import { seedPreset } from "./seed-docs-preset";
import { seedDocumentRequest } from "./seed-docs-request";
import { seedTemplates } from "./seed-docs-templates";

// Phase 3 sample data for the oaktree workspace: letterhead, partials, templates, a preset, generated and finalised
// documents (which fill the vault), extra vault documents and one open document request. Everything runs through the
// real services as a signed-in person (an Admin), because templates, batches and requests need a user. Safe to rerun.
export async function seedDocuments(db: PrismaClient, workspaceId: string, ctx: Ctx): Promise<void> {
  await seedLetterhead(ctx);
  const templateIds = await seedTemplates(db, workspaceId, ctx);
  await seedPreset(db, workspaceId, ctx, templateIds);
  await seedGenerated(db, workspaceId, ctx, templateIds);
  await seedExtraDocuments(db, workspaceId, ctx);
  await seedDocumentRequest(db, workspaceId, ctx);
}

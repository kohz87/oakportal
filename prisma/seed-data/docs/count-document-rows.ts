import type { PrismaClient } from "../../../src/generated/prisma/client";

// Count lines for the Phase 3 rows in one workspace, for the seed summary.
export async function countDocumentRows(db: PrismaClient, workspaceId: string): Promise<string[]> {
  const where = { workspaceId };
  const [templates, partials, presets, generated, vault, requests, items] = await Promise.all([
    db.documentTemplate.count({ where: { ...where, deletedAt: null } }),
    db.templatePartial.count({ where: { ...where, deletedAt: null } }),
    db.documentTemplatePreset.count({ where }),
    db.generatedDocument.count({ where }),
    db.document.count({ where: { ...where, deletedAt: null } }),
    db.clientRequest.count({ where }),
    db.documentRequestItem.count({ where }),
  ]);
  return [
    "DocumentTemplate  " + templates,
    "TemplatePartial   " + partials,
    "TemplatePreset    " + presets,
    "GeneratedDocument " + generated,
    "VaultDocument     " + vault,
    "ClientRequest     " + requests + " (" + items + " items)",
  ];
}

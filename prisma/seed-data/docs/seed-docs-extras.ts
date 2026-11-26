import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { htmlToPdf } from "../../../src/lib/pdf/html-to-pdf";
import { uploadVaultDocument } from "../../../src/server/vault/upload-vault-document";
import { buildExtraDocumentHtml } from "./build-extra-document-html";
import { EXTRA_DOCUMENTS } from "./extra-document-data";
import { GENERATION_UENS } from "./template-seed-data";

// Files the made-up extra documents (rendered to PDF) under each seeded company through the vault upload service.
// A document already filed under that company by name is skipped.
export async function seedExtraDocuments(db: PrismaClient, workspaceId: string, ctx: Ctx): Promise<void> {
  for (const uen of GENERATION_UENS) {
    const company = await db.company.findFirst({ where: { workspaceId, uen, deletedAt: null }, select: { id: true, name: true } });
    if (!company) throw new Error("Seed bug: company " + uen + " is missing; seed the companies first");
    for (const doc of EXTRA_DOCUMENTS) {
      const filed = await db.document.findFirst({ where: { workspaceId, companyId: company.id, fileName: doc.fileName } });
      if (filed) continue;
      const bytes = await htmlToPdf({
        html: buildExtraDocumentHtml(doc, company.name),
        pageSize: "A4",
        margins: { top: 20, right: 20, bottom: 20, left: 20 },
      });
      await uploadVaultDocument(ctx, {
        file: { name: doc.fileName, type: "application/pdf", bytes },
        companyId: company.id,
        category: doc.category,
        source: "STAFF",
      });
    }
  }
}

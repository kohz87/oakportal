import type { PrismaClient } from "../../../src/generated/prisma/client";

// The finalised generated document for a company whose title starts with the template name.
export async function findFinalisedDocument(
  db: PrismaClient,
  workspaceId: string,
  companyName: string,
  templateName: string,
): Promise<{ id: string; companyId: string }> {
  const row = await db.generatedDocument.findFirst({
    where: {
      workspaceId,
      status: "FINALIZED",
      deletedAt: null,
      title: { startsWith: templateName },
      company: { name: { startsWith: companyName } },
    },
    select: { id: true, companyId: true },
  });
  if (!row?.companyId) throw new Error("Seed bug: no finalised " + templateName + " for " + companyName + "; seed the documents first");
  return { id: row.id, companyId: row.companyId };
}

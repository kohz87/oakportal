import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { searchableTerm } from "./searchable-term";
import { buildSnippet } from "./build-snippet";
import { escapeLike } from "@/lib/db/escape-like";

export interface VaultSnippet {
  pageNumber: number;
  snippet: string;
}

// For each given document (ID numbers in the snippet are masked as S••••567A; a term that is an ID number finds nothing), the first page whose text holds the search term and a snippet around it, keyed by document id.
export async function findVaultSnippets(ctx: Ctx, documentIds: string[], term: string): Promise<Map<string, VaultSnippet>> {
  await requirePermission(ctx, "vault", "read");
  const out = new Map<string, VaultSnippet>();
  const q = searchableTerm(term.trim().slice(0, 200));
  if (!q || documentIds.length === 0) return out;
  const scoped = getScopedDb(ctx);
  const owners = await scoped.processingDocument.findMany({ where: { documentId: { in: documentIds } }, select: { id: true, documentId: true } });
  const documentOf = new Map(owners.map((owner) => [owner.id, owner.documentId]));
  const pages = await scoped.documentPage.findMany({
    where: { text: { contains: escapeLike(q), mode: "insensitive" }, processingDocumentId: { in: [...documentOf.keys()] } },
    orderBy: { pageNumber: "asc" },
    select: { pageNumber: true, text: true, processingDocumentId: true },
  });
  for (const page of pages) {
    const id = documentOf.get(page.processingDocumentId);
    if (id === undefined || out.has(id) || !page.text) continue;
    out.set(id, { pageNumber: page.pageNumber, snippet: maskIdText(buildSnippet(page.text, q)) });
  }
  return out;
}

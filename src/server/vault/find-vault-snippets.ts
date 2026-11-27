import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { maskIdNumbers } from "@/server/intake/extraction/mask-id-numbers";
import { buildSnippet } from "./build-snippet";

export interface VaultSnippet {
  pageNumber: number;
  snippet: string;
}

// For each given document (ID numbers in the snippet are masked), the first page whose text holds the search term and a snippet around it, keyed by document id.
export async function findVaultSnippets(ctx: Ctx, documentIds: string[], term: string): Promise<Map<string, VaultSnippet>> {
  await requirePermission(ctx, "vault", "read");
  const out = new Map<string, VaultSnippet>();
  const q = term.trim().slice(0, 200);
  if (!q || documentIds.length === 0) return out;
  const pages = await getScopedDb(ctx).documentPage.findMany({
    where: { text: { contains: q, mode: "insensitive" }, processingDocument: { is: { documentId: { in: documentIds } } } },
    orderBy: { pageNumber: "asc" },
    select: { pageNumber: true, text: true, processingDocument: { select: { documentId: true } } },
  });
  for (const page of pages) {
    const id = page.processingDocument.documentId;
    if (out.has(id) || !page.text) continue;
    out.set(id, { pageNumber: page.pageNumber, snippet: maskIdNumbers(buildSnippet(page.text, q)) });
  }
  return out;
}

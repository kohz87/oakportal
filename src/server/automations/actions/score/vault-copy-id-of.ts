import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The vault document made when a generated document was finalised. lockFinalisedDocument keeps its id in the document's metadata. Null when the
// document is gone or has no vault copy yet.
export async function vaultCopyIdOf(ctx: Ctx, documentId: string): Promise<string | null> {
  const document = await getScopedDb(ctx).generatedDocument.findFirst({
    where: { id: documentId, deletedAt: null },
    select: { metadata: true },
  });
  const metadata = document?.metadata as Record<string, unknown> | null | undefined;
  const vaultId = metadata?.vaultDocumentId;
  return typeof vaultId === "string" && vaultId !== "" ? vaultId : null;
}

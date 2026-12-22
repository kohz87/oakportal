import { z } from "zod";
import type { ScopedTx } from "@/lib/db/scoped-types";
import type { TypedIds } from "@/lib/live-doc/mask-typed-ids";

const STORED = z.object({ typedIds: z.record(z.string(), z.string()) });

// The full ID numbers typed for a live document, from its batch item (configuration.typedIds): the document and its versions hold them masked.
export async function loadTypedIds(db: Pick<ScopedTx, "documentGenerationBatchItem">, documentId: string): Promise<TypedIds> {
  const item = await db.documentGenerationBatchItem.findFirst({ where: { generatedDocumentId: documentId }, orderBy: { createdAt: "desc" }, select: { configuration: true } });
  return STORED.safeParse(item?.configuration).data?.typedIds ?? {};
}

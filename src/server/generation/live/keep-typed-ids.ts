import { isRecord } from "@/lib/db/is-record";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { toInputJson } from "@/lib/db/to-input-json";
import { ConflictError } from "@/lib/errors";
import type { TypedIds } from "@/lib/live-doc/mask-typed-ids";

// Adds the ID numbers typed for a live document to its batch item. None is taken away: an older version may still print it. Call it in the
// transaction that stores the document, holding its lock.
export async function keepTypedIds(tx: ScopedTx, documentId: string, typedIds: TypedIds): Promise<void> {
  if (Object.keys(typedIds).length === 0) return;
  const item = await tx.documentGenerationBatchItem.findFirst({ where: { generatedDocumentId: documentId }, orderBy: { createdAt: "desc" }, select: { id: true, configuration: true } });
  if (!item) throw new ConflictError("The ID number typed here can't be kept, because this document has no generation record.");
  const configuration = isRecord(item.configuration) ? item.configuration : {};
  const known = isRecord(configuration.typedIds) ? configuration.typedIds : {};
  if (Object.keys(typedIds).every((key) => Object.hasOwn(known, key))) return;
  await tx.documentGenerationBatchItem.updateMany({ where: { id: item.id }, data: { configuration: toInputJson({ ...configuration, typedIds: { ...known, ...typedIds } }) } });
}

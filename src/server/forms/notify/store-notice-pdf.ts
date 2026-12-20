import type { Ctx } from "@/lib/ctx/types";
import { storeFile } from "@/lib/storage/store-file";

// Stores the response PDF for one staff notice. A mail attachment is a reference to a stored file, so the bytes are kept until the mail is sent;
// the caller discards the file afterwards.
export async function storeNoticePdf(
  ctx: Ctx,
  input: { name: string; bytes: Uint8Array },
): Promise<{ storedFileId: string; size: number; storageKey: string }> {
  const file = await storeFile(ctx, { name: input.name, mimeType: "application/pdf", bytes: input.bytes });
  return { storedFileId: file.id, size: file.sizeBytes, storageKey: file.storageKey };
}

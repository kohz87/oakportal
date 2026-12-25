import type { Ctx } from "@/lib/ctx/types";
import { readStoredFile } from "@/lib/storage/read-file";
import { loadOtherSignatures } from "./load-other-signatures";

// The picture of one other signer's box, for the signing page's picture route. Only a PNG is served. Null when this signer may not
// see that box, or the picture is not a PNG.
export async function loadOtherSignatureFile(
  ctx: Ctx,
  input: { recipientId: string; fieldId: string; accessVerified: boolean; now: Date },
): Promise<Uint8Array | null> {
  const rows = await loadOtherSignatures(ctx, input);
  const row = rows.find((item) => item.fieldId === input.fieldId);
  if (!row || row.kind === "text") return null;
  const { file, bytes } = await readStoredFile(ctx, row.imageFileId);
  return file.mimeType === "image/png" ? bytes : null;
}

import { createHash } from "node:crypto";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import type { Ctx } from "@/lib/ctx/types";
import { AppError, ConflictError, NotFoundError } from "@/lib/errors";
import { readStoredFile } from "@/lib/storage/read-file";
import { resolveGeneratedSource } from "./resolve-generated-source";
import { resolveVaultSource } from "./resolve-vault-source";

// Reads one document of an envelope for copying, and checks it is still the file that was sent. Returns the bytes, or a plain
// sentence saying why not. Permission errors are not turned into a sentence; they are rethrown.
export async function copyEnvelopeSource(
  ctx: Ctx,
  document: { fileName: string; vaultDocumentId: string | null; generatedDocumentId: string | null; storedFileId: string | null; originalHash: string },
): Promise<{ bytes: Uint8Array } | { problem: string }> {
  const name = maskIdText(document.fileName);
  try {
    let bytes: Uint8Array;
    if (document.vaultDocumentId) bytes = (await resolveVaultSource(ctx, document.vaultDocumentId)).bytes;
    else if (document.generatedDocumentId) bytes = (await resolveGeneratedSource(ctx, document.generatedDocumentId)).bytes;
    else if (document.storedFileId) bytes = (await readStoredFile(ctx, document.storedFileId)).bytes;
    else return { problem: name + " could not be read." };
    if (createHash("sha256").update(bytes).digest("hex") !== document.originalHash) {
      return { problem: name + " has changed since it was sent." };
    }
    return { bytes };
  } catch (err) {
    if (err instanceof NotFoundError) return { problem: name + " is no longer available." };
    if (err instanceof ConflictError) return { problem: name + ": " + err.message };
    if (err instanceof AppError) throw err;
    return { problem: name + " could not be read." };
  }
}

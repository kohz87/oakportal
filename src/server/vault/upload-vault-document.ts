import type { Ctx } from "@/lib/ctx/types";
import { assertPersonWrite } from "./assert-person-write";
import { PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { storeFile } from "@/lib/storage/store-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildUploadPages } from "./build-upload-pages";
import { createVaultRows, UPLOAD_SOURCE_BY_VAULT_SOURCE } from "./create-vault-rows";
import { detectVaultFile } from "./detect-vault-file";
import { discardStoredFile } from "./discard-stored-file";
import { findDuplicateByHash } from "./find-duplicate-by-hash";
import { resolveUploadLinks } from "./resolve-upload-links";
import { uploadVaultSchema } from "./schemas";
import { sha256Hex } from "./sha256-hex";
import type { UploadVaultDocumentInput, UploadVaultDocumentResult } from "./vault-types";

// Files one document into the vault. Order: permission, detect the real type, check links, hash and read pages,
// then store the bytes, then write the rows. A file that fails a check is never stored.
// Client-request uploads (channel "client-link") are allowed only for a request item, and carry no staff user.
export async function uploadVaultDocument(
  ctx: Ctx,
  input: UploadVaultDocumentInput,
): Promise<UploadVaultDocumentResult> {
  assertPersonWrite(ctx);
  const valid = parseOrThrow(uploadVaultSchema, input);
  if (ctx.channel === "client-link") {
    if (valid.source !== "CLIENT_REQUEST" || !valid.requestItemId) {
      throw new PermissionError("Client links can only upload to a document request.");
    }
  } else {
    await requirePermission(ctx, "vault", "create");
  }
  const detected = await detectVaultFile(valid.file.bytes);
  const links = await resolveUploadLinks(ctx, valid);
  const fileHash = sha256Hex(valid.file.bytes);
  const duplicateOf = await findDuplicateByHash(ctx, fileHash, links.companyId);
  const set = await buildUploadPages(detected.kind, valid.file.bytes);
  const stored = await storeFile(ctx, {
    name: valid.file.name,
    mimeType: detected.mimeType,
    bytes: valid.file.bytes,
  });
  try {
    const documentId = await createVaultRows(ctx, {
      fileId: stored.id,
      fileName: valid.file.name,
      kind: detected.kind,
      mimeType: detected.mimeType,
      category: valid.category ?? null,
      links,
      fileHash,
      set,
      duplicateOf,
      source: valid.source,
      uploadSource: UPLOAD_SOURCE_BY_VAULT_SOURCE[valid.source],
    });
    return { documentId, duplicateOfId: duplicateOf?.documentId ?? null };
  } catch (err) {
    await discardStoredFile(ctx, stored);
    throw err;
  }
}

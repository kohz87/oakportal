import { fileTypeFromBuffer } from "file-type";
import { ValidationError } from "@/lib/errors";
import { VAULT_MIME_BY_KIND, type VaultKind } from "./vault-constants";

const KIND_BY_MIME: Record<string, VaultKind> = {
  "application/pdf": "PDF",
  "image/png": "PNG",
  "image/jpeg": "JPEG",
  [VAULT_MIME_BY_KIND.DOCX]: "DOCX",
  [VAULT_MIME_BY_KIND.XLSX]: "XLSX",
};

// Detects the real type from the bytes. Only PDF, PNG, JPEG, DOCX and XLSX are accepted.
export async function detectVaultFile(bytes: Uint8Array): Promise<{ kind: VaultKind; mimeType: string }> {
  const found = await fileTypeFromBuffer(bytes);
  const kind = found ? KIND_BY_MIME[found.mime] : undefined;
  if (!kind) {
    throw new ValidationError("Choose a PDF, PNG, JPEG, Word (DOCX) or Excel (XLSX) file.", {
      file: ["This file type is not accepted."],
    });
  }
  return { kind, mimeType: VAULT_MIME_BY_KIND[kind] };
}

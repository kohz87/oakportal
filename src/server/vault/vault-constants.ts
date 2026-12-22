import { MAX_UPLOAD_BYTES } from "@/lib/uploads/max-upload-bytes";
// Accepted vault file kinds and their MIME types. The kind is detected from the bytes, never from the file name.
export const MAX_VAULT_FILE_BYTES = MAX_UPLOAD_BYTES;

export const VAULT_KINDS = ["PDF", "PNG", "JPEG", "DOCX", "XLSX"] as const;
export type VaultKind = (typeof VAULT_KINDS)[number];

export const VAULT_MIME_BY_KIND: Record<VaultKind, string> = {
  PDF: "application/pdf",
  PNG: "image/png",
  JPEG: "image/jpeg",
  DOCX: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  XLSX: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

export const VAULT_UPLOAD_SOURCES = ["STAFF", "CLIENT_REQUEST", "GENERATED"] as const;
export type VaultUploadSource = (typeof VAULT_UPLOAD_SOURCES)[number];

/** The most history lines of a document that its page lists. */
export const VAULT_HISTORY_LIMIT = 100;

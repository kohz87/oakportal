import type { DocumentCategory, UploadSource } from "@/generated/prisma/client";
import type { VaultKind, VaultUploadSource } from "./vault-constants";

export interface VaultUploadFileInput {
  name: string;
  type: string;
  bytes: Uint8Array;
}

export interface UploadVaultDocumentInput {
  file: VaultUploadFileInput;
  companyId?: string | null;
  contactId?: string | null;
  category?: string | null;
  source: VaultUploadSource;
  requestItemId?: string | null;
}

export interface UploadVaultDocumentResult {
  documentId: string;
  duplicateOfId: string | null;
}

export interface NewVaultPage {
  pageNumber: number;
  widthPx: number;
  heightPx: number;
  rotationDeg: number;
  text: string | null;
}

export interface UploadPageSet {
  kind: VaultKind;
  pageCount: number | null;
  pages: NewVaultPage[];
  isEncryptedPdf: boolean;
  failure: string | null;
}

export interface ResolvedUploadLinks {
  companyId: string | null;
  contactId: string | null;
  requestItemId: string | null;
}

export interface DuplicateOrigin {
  documentId: string;
  processingDocumentId: string;
}

export interface CreateVaultRowsInput {
  fileId: string;
  fileName: string;
  kind: VaultKind;
  mimeType: string;
  category: DocumentCategory | null;
  links: ResolvedUploadLinks;
  fileHash: string;
  set: UploadPageSet;
  duplicateOf: DuplicateOrigin | null;
  source: VaultUploadSource;
  uploadSource: UploadSource;
}

export interface VaultEventInput {
  processingDocumentId: string;
  companyId: string | null;
  eventType: string;
  fromState?: string | null;
  toState?: string | null;
  reason?: string | null;
}

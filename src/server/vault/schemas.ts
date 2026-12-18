import { DocumentCategory, DocumentLinkType, DocumentSubCategory, DuplicateAction } from "@/generated/prisma/client";
import { z } from "zod";
import { MAX_VAULT_FILE_BYTES, VAULT_UPLOAD_SOURCES } from "./vault-constants";
import { VAULT_SORT_KEYS } from "./vault-sort-keys";

const id = z.string().trim().min(1).max(64);
const optionalId = id.nullable().optional();
const note = z.string().trim().max(500).nullable().optional();

export const uploadVaultSchema = z.object({
  file: z.object({
    name: z.string().trim().min(1, "File name is required").max(255),
    bytes: z
      .instanceof(Uint8Array)
      .refine((bytes) => bytes.byteLength > 0, "File is empty")
      .refine((bytes) => bytes.byteLength <= MAX_VAULT_FILE_BYTES, "File is larger than 25 MB"),
  }),
  companyId: optionalId,
  contactId: optionalId,
  category: z.enum(DocumentCategory).nullable().optional(),
  source: z.enum(VAULT_UPLOAD_SOURCES),
  requestItemId: optionalId,
});

export const listVaultSchema = z.object({
  status: z.enum(["all", "queued", "processing", "review", "filed", "failed", "duplicates", "approved"]).default("all"),
  category: z.enum(DocumentCategory).nullable().optional(),
  companyId: optionalId,
  tagId: optionalId,
  q: z.string().trim().max(200).optional(),
  limit: z.number().int().min(1).max(500).optional(),
  page: z.number().int().min(1).max(100000).optional(),
  // True only for a caller that shows the status counts; otherwise they are not read and come back as zeros.
  withCounts: z.boolean().default(false),
  // Only these documents (a link that names one).
  ids: z.array(id).max(20).optional(),
  // The documents of one client folder: the (category, document type) pairs that file into it.
  folderMatch: z.array(z.object({ category: z.enum(DocumentCategory).nullable(), documentType: z.string().max(200) })).max(300).optional(),
  // A column sort of the queue (see VAULT_SORT_KEYS); without it the newest come first.
  sort: z.object({ key: z.enum(VAULT_SORT_KEYS), dir: z.enum(["asc", "desc"]) }).optional(),
});

export const documentIdSchema = z.object({ documentId: id });

export const updateVaultSchema = z.object({
  documentId: id,
  // A partial update: a field left out stays as it is; null clears the category, sub-category or company.
  name: z.string().trim().min(1, "Name is required").max(255).optional(),
  category: z.enum(DocumentCategory).nullable().optional(),
  subCategory: z.enum(DocumentSubCategory).nullable().optional(),
  companyId: optionalId,
  contactIds: z.array(id).max(50).optional(),
});

export const addTagSchema = z.object({
  documentId: id,
  name: z.string().trim().min(1, "Tag name is required").max(40),
});

export const removeTagSchema = z.object({ documentId: id, tagId: id });

export const linkDocumentSchema = z.object({
  documentId: id,
  targetDocumentId: id,
  linkType: z.enum(DocumentLinkType).default("RELATED"),
  notes: note,
});

export const unlinkDocumentSchema = z.object({ documentId: id, linkId: id });

export const duplicateDecisionSchema = z.object({
  documentId: id,
  decision: z.enum(DuplicateAction),
  reason: note,
});

export const deleteVaultSchema = z.object({ documentId: id, reason: note });
export const fileWithoutReadingSchema = z.object({ documentId: id, reason: note });

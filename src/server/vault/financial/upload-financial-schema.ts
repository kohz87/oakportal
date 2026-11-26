import { DocumentCategory } from "@/generated/prisma/client";
import { MAX_VAULT_FILE_BYTES } from "@/server/vault/vault-constants";
import { z } from "zod";
import { MAX_CONTEXT_CHARS, MAX_MERGE_FILES } from "./financial-constants";

// Upload options from the upload panel. The browser's file type is not trusted; each file's real type is found from its bytes.
export const uploadFinancialSchema = z.object({
  files: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(255),
        type: z.string().max(200),
        bytes: z
          .custom<Uint8Array>((value) => value instanceof Uint8Array, "File is missing")
          .refine((bytes) => bytes.byteLength > 0, "File is empty")
          .refine((bytes) => bytes.byteLength <= MAX_VAULT_FILE_BYTES, "File is larger than 25 MB"),
      }),
    )
    .min(1, "Choose at least one file")
    .max(MAX_MERGE_FILES, "Choose at most " + MAX_MERGE_FILES + " files at a time"),
  companyId: z.string().trim().min(1).max(64).nullable().optional(),
  contactId: z.string().trim().min(1).max(64).nullable().optional(),
  category: z.enum(DocumentCategory).nullable().optional(),
  // AUTO reads with AI only for the categories that hold invoices, bills and claims (decided on the server).
  aiMode: z.enum(["AUTO", "AI", "NONE"]),
  model: z.string().trim().min(1).max(200).nullable().optional(),
  additionalContext: z.string().trim().max(MAX_CONTEXT_CHARS).nullable().optional(),
  mergeIntoOne: z.boolean().default(false),
});

export type UploadFinancialInput = z.input<typeof uploadFinancialSchema>;

import { z } from "zod";

export const MAX_STORED_FILE_BYTES = 50 * 1024 * 1024;

export const storeFileSchema = z.object({
  name: z.string().trim().min(1, "File name is required").max(255),
  mimeType: z.string().trim().min(1, "MIME type is required").max(255),
  bytes: z
    .instanceof(Uint8Array)
    .refine((b) => b.byteLength > 0, "File is empty")
    .refine((b) => b.byteLength <= MAX_STORED_FILE_BYTES, "File is larger than 50 MB"),
});

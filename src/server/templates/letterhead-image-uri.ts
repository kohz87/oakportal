import type { Ctx } from "@/lib/ctx/types";
import { readStoredFile } from "@/lib/storage/read-file";
import { imageDataUri } from "@/lib/templates/image-data-uri";

// A letterhead image as a data URI, or null when there is no image.
export async function letterheadImageUri(ctx: Ctx, fileId: string | null): Promise<string | null> {
  if (!fileId) return null;
  const { file, bytes } = await readStoredFile(ctx, fileId);
  return imageDataUri(file.mimeType, bytes);
}

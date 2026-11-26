import type { Ctx } from "@/lib/ctx/types";
import { imageDataUri } from "@/lib/templates/image-data-uri";
import { readStoredFile } from "@/lib/storage/read-file";

// A stored image as a data URI for the letterhead band, or null when there is no image.
export async function fileDataUri(ctx: Ctx, fileId: string | null): Promise<string | null> {
  if (!fileId) return null;
  const { file, bytes } = await readStoredFile(ctx, fileId);
  return imageDataUri(file.mimeType, bytes);
}


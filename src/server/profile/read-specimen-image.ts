import type { Ctx } from "@/lib/ctx/types";
import { readStoredFile } from "@/lib/storage/read-file";

// One saved image as a PNG data URL for the page to show. An unreadable file counts as not saved.
export async function readSpecimenImage(ctx: Ctx, fileId: string | null): Promise<string | null> {
  if (!fileId) return null;
  try {
    const { bytes } = await readStoredFile(ctx, fileId);
    return "data:image/png;base64," + Buffer.from(bytes).toString("base64");
  } catch {
    return null;
  }
}

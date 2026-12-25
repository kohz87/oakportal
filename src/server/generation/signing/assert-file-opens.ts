import type { Ctx } from "@/lib/ctx/types";
import { readStoredFile } from "@/lib/storage/read-file";
import { readPageCount } from "@/server/esigning/read-page-count";
import { EnvelopeStop } from "./envelope-stop";

// Opens the stored PDF of a document. All of a company's are opened before the first is finalised, so none is when another is missing or damaged.
export async function assertFileOpens(ctx: Ctx, { id, title, pdfFileId }: { id: string; title: string; pdfFileId: string | null }): Promise<void> {
  try {
    if (!pdfFileId) throw new Error("No PDF.");
    await readPageCount((await readStoredFile(ctx, pdfFileId)).bytes);
  } catch {
    throw new EnvelopeStop("file", "The stored PDF of " + title + " is missing or damaged, so no envelope was made.", [id]);
  }
}

import { ValidationError } from "@/lib/errors";
import { detectVaultFile } from "@/server/vault/detect-vault-file";
import { MAX_BATCH_PIXELS, MAX_MERGE_FILES } from "./financial-constants";
import { fitImageToPage } from "./fit-image-to-page";
import { readMergeImageSize } from "./read-merge-image-size";
import { runMergeWorker, type MergeJobItem } from "./run-merge-worker";

export interface MergeSourceFile {
  name: string;
  bytes: Uint8Array;
}

// Joins PDF, PNG and JPEG files into one PDF, in the order given. Each file's type is found from its bytes. Images go
// on A4 pages, scaled to fit. Other types are refused, as is a password-protected PDF. Picture sizes are checked from their
// headers first (per image and per batch), then the merge runs in a worker with memory and time limits.
export async function mergeFilesToPdf(files: MergeSourceFile[]): Promise<Uint8Array> {
  if (files.length < 2) {
    throw new ValidationError("Choose at least two files to merge.", { files: ["Choose at least two files."] });
  }
  if (files.length > MAX_MERGE_FILES) {
    throw new ValidationError("Choose at most " + MAX_MERGE_FILES + " files to merge.", { files: ["Too many files."] });
  }
  const items: MergeJobItem[] = [];
  let pixels = 0;
  for (const file of files) {
    const { kind } = await detectVaultFile(file.bytes);
    if (kind === "PDF") {
      items.push({ name: file.name, kind, bytes: file.bytes });
    } else if (kind === "PNG" || kind === "JPEG") {
      const size = readMergeImageSize(file.name, file.bytes, kind);
      pixels += size.width * size.height;
      if (pixels > MAX_BATCH_PIXELS) {
        throw new ValidationError(
          "These pictures are too large to merge together (at most " + Math.round(MAX_BATCH_PIXELS / 1_000_000) + " megapixels in all). Upload them separately.",
          { files: ["Pictures are too large to merge."] },
        );
      }
      items.push({ name: file.name, kind, bytes: file.bytes, placed: fitImageToPage(size.width, size.height) });
    } else {
      throw new ValidationError("Only PDF, PNG and JPEG files can be merged. " + file.name + " is not one of them.", {
        files: ["Remove this file to merge."],
      });
    }
  }
  return runMergeWorker(items);
}

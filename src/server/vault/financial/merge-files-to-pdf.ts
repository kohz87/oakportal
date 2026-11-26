import { PDFDocument } from "pdf-lib";
import { ValidationError } from "@/lib/errors";
import { detectVaultFile } from "@/server/vault/detect-vault-file";
import { appendImageFile } from "./append-image-file";
import { appendPdfFile } from "./append-pdf-file";
import { MAX_MERGE_FILES } from "./financial-constants";

export interface MergeSourceFile {
  name: string;
  bytes: Uint8Array;
}

// Joins PDF, PNG and JPEG files into one PDF, in the order given. Each file's type is found from its bytes. Images go
// on A4 pages, scaled to fit. Other types are refused, as is a password-protected PDF.
export async function mergeFilesToPdf(files: MergeSourceFile[]): Promise<Uint8Array> {
  if (files.length < 2) {
    throw new ValidationError("Choose at least two files to merge.", { files: ["Choose at least two files."] });
  }
  if (files.length > MAX_MERGE_FILES) {
    throw new ValidationError("Choose at most " + MAX_MERGE_FILES + " files to merge.", { files: ["Too many files."] });
  }
  const merged = await PDFDocument.create();
  for (const file of files) {
    const { kind } = await detectVaultFile(file.bytes);
    if (kind === "PDF") {
      await appendPdfFile(merged, file);
    } else if (kind === "PNG" || kind === "JPEG") {
      await appendImageFile(merged, file, kind);
    } else {
      throw new ValidationError("Only PDF, PNG and JPEG files can be merged. " + file.name + " is not one of them.", {
        files: ["Remove this file to merge."],
      });
    }
  }
  return merged.save();
}

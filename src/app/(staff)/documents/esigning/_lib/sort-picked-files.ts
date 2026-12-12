import { MAX_UPLOAD_BYTES } from "@/lib/uploads/max-upload-bytes";

export interface PickedFiles {
  pdfs: File[];
  failures: string[];
}

// Splits the files a person dropped or chose into PDFs to add and one plain line per file that cannot be used.
// A file that fails does not stop the ones after it.
export function sortPickedFiles(files: ArrayLike<File> | null | undefined): PickedFiles {
  const result: PickedFiles = { pdfs: [], failures: [] };
  if (!files) return result;
  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      result.failures.push(`${file.name}: not a PDF. Only PDF files can be signed; convert Word or Excel files to PDF first.`);
    } else if (file.size > MAX_UPLOAD_BYTES) {
      result.failures.push(`${file.name}: over 25 MB. Choose a smaller PDF.`);
    } else {
      result.pdfs.push(file);
    }
  }
  return result;
}

import { PDFDocument } from "pdf-lib";
import { ValidationError } from "@/lib/errors";

// Opens the original's bytes as a PDF. A file that cannot be opened (damaged or password protected) cannot be split.
export async function loadSplitSource(bytes: Uint8Array): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(bytes);
  } catch {
    throw new ValidationError("This PDF could not be opened, so it cannot be split. It may be damaged or password protected.");
  }
}

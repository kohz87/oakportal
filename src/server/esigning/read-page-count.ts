import { PDFDocument } from "pdf-lib";
import { ValidationError } from "@/lib/errors";

// Page count of a PDF. Password-protected or damaged files are refused, because signature fields cannot be placed on them.
export async function readPageCount(bytes: Uint8Array): Promise<number> {
  try {
    const document = await PDFDocument.load(bytes);
    return document.getPageCount();
  } catch {
    throw new ValidationError("This PDF cannot be read. Remove any password and try again.", {
      file: ["This PDF cannot be read."],
    });
  }
}

import { plainDocumentTitle, READING_MARK } from "./plain-document-title";

// The file name of one document of a completed envelope, as the completion mail lists it: "Lease.pdf" becomes "Lease (signed).pdf", and "Lease (sent for
// reading).pdf" when nobody signed on it.
export function signedCopyName(fileName: string, signed = true): string {
  return plainDocumentTitle(fileName) + (signed ? " (signed)" : READING_MARK) + ".pdf";
}

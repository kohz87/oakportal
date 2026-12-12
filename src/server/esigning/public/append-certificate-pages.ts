import { PDFDocument } from "pdf-lib";

// Appends every page of the certificate, in order, to the end of the signed document and returns the new PDF.
// No page is resized or redrawn. Throws when either file cannot be read as a PDF; the caller decides what that means.
export async function appendCertificatePages(signed: Uint8Array, certificate: PDFDocument): Promise<Uint8Array> {
  const out = await PDFDocument.load(signed);
  const pages = await out.copyPages(certificate, certificate.getPageIndices());
  for (const page of pages) out.addPage(page);
  return out.save();
}

import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

// The letters of each page of a PDF in the order they are printed, without spaces and bullets.
export async function readPdfPages(bytes: Uint8Array): Promise<string[]> {
  const pdf = await getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  const pages: string[] = [];
  for (let number = 1; number <= pdf.numPages; number++) {
    const { items } = await (await pdf.getPage(number)).getTextContent();
    pages.push(items.map((item) => ("str" in item ? item.str : "")).join("").replace(/[\s•]/g, ""));
  }
  return pages;
}

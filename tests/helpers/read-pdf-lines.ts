import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

// The letters of each line of each page of a PDF, from the top; what stands beside each other in a table is one line. Without spaces, bullets and numbers, in the order of the alphabet.
export async function readPdfLines(bytes: Uint8Array): Promise<string[][]> {
  const pdf = await getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  const pages: string[][] = [];
  for (let number = 1; number <= pdf.numPages; number++) {
    const { items } = await (await pdf.getPage(number)).getTextContent();
    const lines: { y: number; text: string }[] = [];
    for (const item of items) {
      if (!("str" in item) || item.str.trim() === "") continue;
      const y = item.transform[5] as number;
      const line = lines.find((one) => Math.abs(one.y - y) < 3);
      if (line) line.text += item.str;
      else lines.push({ y, text: item.str });
    }
    pages.push(lines.sort((a, b) => b.y - a.y).map(({ text }) => [...text.replace(/[\s•\d.]/g, "")].sort().join("")).filter(Boolean));
  }
  return pages;
}

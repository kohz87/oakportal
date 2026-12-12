// "1 signed PDF" or "2 signed PDFs".
export function pdfCountText(n: number): string {
  return n + (n === 1 ? " signed PDF" : " signed PDFs");
}

import type { ViewerPage } from "../_components/VaultViewer";

// The pages the viewer lists. Pages read from the file come first; a file nobody has read yet (no AI connector, or not run yet)
// has none, so a PDF shows the pages the browser finds in it and an image shows as one page. Other kinds have no pages here.
export function viewerPages(read: readonly ViewerPage[], kind: string, pdfPageCount: number): ViewerPage[] {
  if (read.length > 0) return [...read];
  const count = kind === "PDF" ? pdfPageCount : kind === "PNG" || kind === "JPEG" ? 1 : 0;
  return Array.from({ length: count }, (_, index) => ({ pageNumber: index + 1, text: null }));
}

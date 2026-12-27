import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

// How many dark dots each page of a PDF has in its top and bottom margin, beside the lines of the letterhead (skip). All in points.
export async function readMarginInk(bytes: Uint8Array, { margin, skip }: { margin: number; skip: { from: number; to: number } }): Promise<number[]> {
  const pdf = await getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  const factory = pdf.canvasFactory as { create(width: number, height: number): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } };
  const pages: number[] = [];
  for (let number = 1; number <= pdf.numPages; number++) {
    const page = await pdf.getPage(number);
    const viewport = page.getViewport({ scale: 1 });
    const [width, height] = [Math.floor(viewport.width), Math.floor(viewport.height)];
    const { canvas, context } = factory.create(width, height);
    await page.render({ canvas, canvasContext: context, viewport }).promise;
    const { data } = context.getImageData(0, 0, width, height);
    let dark = 0;
    for (let y = 0; y < height; y++) {
      const edge = Math.min(y, height - 1 - y);
      if (edge >= margin || (edge >= skip.from && edge < skip.to)) continue;
      for (let x = 0; x < width; x++) if (data[(y * width + x) * 4]! < 200) dark++;
    }
    pages.push(dark);
  }
  return pages;
}

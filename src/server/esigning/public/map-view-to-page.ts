import type { PDFPage } from "pdf-lib";

export interface ViewMapper {
  viewWidth: number;
  viewHeight: number;
  rotation: 0 | 90 | 180 | 270;
  // Turns a point in the viewer's page (origin top-left, y down, rotation and CropBox applied) into PDF user space.
  toPage: (u: number, v: number) => { x: number; y: number };
}

// The page as the field wizard (pdf.js) shows it: the CropBox, turned by the page rotation. Field fractions are measured there.
export function mapViewToPage(page: PDFPage): ViewMapper {
  const crop = page.getCropBox();
  const angle = ((Math.round(page.getRotation().angle) % 360) + 360) % 360;
  const rotation = (angle === 90 || angle === 180 || angle === 270 ? angle : 0) as 0 | 90 | 180 | 270;
  const w = crop.width;
  const h = crop.height;
  const sideways = rotation === 90 || rotation === 270;
  const toPage = (u: number, v: number) => {
    let x: number;
    let y: number;
    if (rotation === 90) {
      x = v;
      y = u;
    } else if (rotation === 180) {
      x = w - u;
      y = v;
    } else if (rotation === 270) {
      x = w - v;
      y = h - u;
    } else {
      x = u;
      y = h - v;
    }
    return { x: crop.x + x, y: crop.y + y };
  };
  return { viewWidth: sideways ? h : w, viewHeight: sideways ? w : h, rotation, toPage };
}

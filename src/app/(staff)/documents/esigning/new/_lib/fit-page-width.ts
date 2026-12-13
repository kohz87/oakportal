// How wide to draw a page, as a percent of a preview box, so the whole page fits inside the box.
export function fitPageWidth(pageWidth: number, pageHeight: number, boxRatio: number): number {
  if (pageWidth <= 0 || pageHeight <= 0) return 100;
  const ratio = pageWidth / pageHeight;
  return ratio >= boxRatio ? 100 : Math.round((ratio / boxRatio) * 10000) / 100;
}

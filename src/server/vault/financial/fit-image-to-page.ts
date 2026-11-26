export interface PlacedImage {
  x: number;
  y: number;
  width: number;
  height: number;
}

// Places an image centred on an A4 page (in points), scaled down to fit inside the margin and never enlarged.
export function fitImageToPage(imageWidth: number, imageHeight: number, margin = 36): PlacedImage {
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const availableWidth = pageWidth - 2 * margin;
  const availableHeight = pageHeight - 2 * margin;
  const scale = Math.min(1, availableWidth / imageWidth, availableHeight / imageHeight);
  const width = imageWidth * scale;
  const height = imageHeight * scale;
  return { x: (pageWidth - width) / 2, y: (pageHeight - height) / 2, width, height };
}

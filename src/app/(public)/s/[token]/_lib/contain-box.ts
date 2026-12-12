// The largest rectangle with the same ratio as width × height that fits in the box, centred in it.
export function containBox(
  width: number,
  height: number,
  boxWidth: number,
  boxHeight: number,
): { x: number; y: number; width: number; height: number } {
  const scale = Math.min(boxWidth / width, boxHeight / height);
  const fittedWidth = width * scale;
  const fittedHeight = height * scale;
  return { x: (boxWidth - fittedWidth) / 2, y: (boxHeight - fittedHeight) / 2, width: fittedWidth, height: fittedHeight };
}

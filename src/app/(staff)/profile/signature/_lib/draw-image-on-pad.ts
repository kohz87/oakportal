// Draws a chosen image file onto the pad, scaled to fit and centred, and returns the pad as a PNG data URL.
// Going through the canvas turns any PNG (palette, 16-bit, interlaced) into the plain 8-bit RGBA PNG the signing code accepts.
export async function drawImageOnPad(canvas: HTMLCanvasElement, file: File): Promise<string> {
  if (file.type !== "image/png") throw new Error("Choose a PNG image.");
  const bitmap = await createImageBitmap(file);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot draw the image.");
  context.clearRect(0, 0, canvas.width, canvas.height);
  const scale = Math.min(canvas.width / bitmap.width, canvas.height / bitmap.height, 1);
  const width = bitmap.width * scale;
  const height = bitmap.height * scale;
  context.drawImage(bitmap, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
  bitmap.close();
  return canvas.toDataURL("image/png");
}

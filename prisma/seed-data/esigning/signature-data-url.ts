import { encodeRgbaPng } from "../../../src/server/esigning/public/encode-rgba-png";

// A small made-up signature image (a dark wavy stroke on a transparent 200 x 60 canvas) as a PNG data URL.
export function signatureDataUrl(): string {
  const width = 200;
  const height = 60;
  const rgba = new Uint8Array(width * height * 4);
  for (let x = 10; x < width - 10; x++) {
    const y = Math.round(30 + 15 * Math.sin(x / 12));
    for (const dy of [0, 1, 2]) {
      const offset = ((y + dy) * width + x) * 4;
      rgba.set([20, 30, 60, 255], offset);
    }
  }
  return "data:image/png;base64," + Buffer.from(encodeRgbaPng(width, height, rgba)).toString("base64");
}

import { encodeRgbaPng } from "@/server/esigning/public/encode-rgba-png";

// A drawn stroke, enough ink to pass the blank check.
export function strokePng(top = 40): string {
  const [width, height] = [600, 180];
  const rgba = new Uint8Array(width * height * 4);
  for (let y = top; y < top + 6; y++) {
    for (let x = 40; x < 560; x++) rgba.set([20, 40, 160, 255], (y * width + x) * 4);
  }
  return "data:image/png;base64," + Buffer.from(encodeRgbaPng(width, height, rgba)).toString("base64");
}

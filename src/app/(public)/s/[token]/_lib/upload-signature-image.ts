import { checkSignaturePng } from "./check-signature-png";
import { containBox } from "./contain-box";
import { countInk } from "./count-ink";
import { knockOutWhite } from "./knock-out-white";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

// Turns a chosen PNG or JPEG into the signature picture: fitted to the 600 × 180 box, near-white made transparent, and checked the
// same way as a drawn one. Throws an Error whose message can be shown as it is.
export async function uploadSignatureImage(file: File): Promise<string> {
  if (file.type !== "image/png" && file.type !== "image/jpeg") throw new Error("Choose a PNG or JPEG image.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("The image is too large. Choose one under 10 MB.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("This image could not be read.");
  }
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 180;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This image could not be read.");
  const box = containBox(bitmap.width, bitmap.height, 600, 180);
  context.drawImage(bitmap, box.x, box.y, box.width, box.height);
  bitmap.close();
  const pixels = context.getImageData(0, 0, 600, 180);
  knockOutWhite(pixels.data);
  context.putImageData(pixels, 0, 0);
  if (countInk(pixels.data) < 30) throw new Error("The image looks blank. Choose a darker one.");
  const dataUrl = canvas.toDataURL("image/png");
  const problem = checkSignaturePng(dataUrl);
  if (problem) throw new Error(problem);
  return dataUrl;
}

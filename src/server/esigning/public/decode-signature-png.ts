import { ValidationError } from "@/lib/errors";

export const MAX_SIGNATURE_BYTES = 512 * 1024;
const PREFIX = "data:image/png;base64,";
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

// Decodes a canvas data URL posted by the signing page. Only real PNG bytes within the size cap are accepted.
export function decodeSignaturePng(dataUrl: string): Uint8Array {
  if (!dataUrl.startsWith(PREFIX)) throw new ValidationError("The signature could not be read.", { signature: ["Draw or type your signature."] });
  const bytes = new Uint8Array(Buffer.from(dataUrl.slice(PREFIX.length), "base64"));
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_SIGNATURE_BYTES) {
    throw new ValidationError("The signature is too large or empty.", { signature: ["Draw or type your signature again."] });
  }
  if (!PNG_MAGIC.every((b, i) => bytes[i] === b)) {
    throw new ValidationError("The signature could not be read.", { signature: ["Draw or type your signature again."] });
  }
  return bytes;
}

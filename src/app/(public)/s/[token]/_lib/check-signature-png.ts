import { MAX_SIGNATURE_BYTES } from "@/server/esigning/public/decode-signature-png";
import { MAX_SIGNATURE_HEIGHT, MAX_SIGNATURE_WIDTH } from "@/server/esigning/public/check-png-header";

// The same rules the server applies to a signature picture, checked in the browser before the picture is accepted. Returns the
// message to show, or null when the picture is fine.
const PREFIX = "data:image/png;base64,";
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const NOT_READ = "The picture could not be read.";
const TOO_LARGE = "The picture is too large. Use a simpler one.";
const CANNOT_USE = "The picture could not be used. Draw or type instead.";

export function checkSignaturePng(dataUrl: string): string | null {
  if (!dataUrl.startsWith(PREFIX)) return NOT_READ;
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(dataUrl.slice(PREFIX.length)), (char) => char.charCodeAt(0));
  } catch {
    return NOT_READ;
  }
  if (bytes.byteLength > MAX_SIGNATURE_BYTES) return TOO_LARGE;
  if (bytes.byteLength < 33 || PNG_MAGIC.some((byte, i) => bytes[i] !== byte)) return NOT_READ;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const isHeader = view.getUint32(8) === 13 && String.fromCharCode(bytes[12]!, bytes[13]!, bytes[14]!, bytes[15]!) === "IHDR";
  if (!isHeader) return NOT_READ;
  const width = view.getUint32(16);
  const height = view.getUint32(20);
  if (width < 1 || height < 1 || width > MAX_SIGNATURE_WIDTH || height > MAX_SIGNATURE_HEIGHT) return CANNOT_USE;
  const depth = bytes[24];
  const colour = bytes[25];
  const compression = bytes[26];
  const filter = bytes[27];
  const interlace = bytes[28];
  if (depth !== 8 || colour !== 6 || compression !== 0 || filter !== 0 || interlace !== 0) return CANNOT_USE;
  return null;
}

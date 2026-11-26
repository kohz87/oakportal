export interface PixelSize {
  width: number;
  height: number;
}

// Reads width and height from the IHDR chunk. Returns null when the bytes are not a PNG.
export function readPngSize(bytes: Uint8Array): PixelSize | null {
  const signature = [0x89, 0x50, 0x4e, 0x47];
  if (bytes.byteLength < 24 || !signature.every((byte, index) => bytes[index] === byte)) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

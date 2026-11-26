import { fileTypeFromBuffer } from "file-type";

// The real type from the bytes, never from the file name or the browser. Undefined when it is not recognised.
export async function detectUploadType(bytes: Uint8Array): Promise<string | undefined> {
  const found = await fileTypeFromBuffer(bytes);
  return found?.mime;
}

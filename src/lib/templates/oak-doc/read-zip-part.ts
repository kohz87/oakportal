import type JSZip from "jszip";
import { readZipBytes } from "./read-zip-bytes";

// The text of one part of a Word file, or undefined when it has none. At most 20 MB is unpacked, whatever size the zip declared.
export async function readZipPart(zip: JSZip, name: string): Promise<string | undefined> {
  const bytes = await readZipBytes(zip, name);
  return bytes && new TextDecoder().decode(bytes);
}

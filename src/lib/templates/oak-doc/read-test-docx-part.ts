import JSZip from "jszip";

// One part of a Word file made in a test, as text.
export async function readPart(bytes: Uint8Array, name: string): Promise<string> {
  const zip = await JSZip.loadAsync(bytes);
  return zip.file(name)!.async("string");
}

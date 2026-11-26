// A data URI for embedding an image in HTML that is printed by the PDF renderer.
export function imageDataUri(mimeType: string, bytes: Uint8Array): string {
  return "data:" + mimeType + ";base64," + Buffer.from(bytes).toString("base64");
}

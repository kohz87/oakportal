// Copies ASCII text into a fixed-width header field. The rest of the field stays zero.
export function writeAsciiField(header: Uint8Array, offset: number, width: number, text: string): void {
  const bytes = Buffer.from(text, "utf8");
  if (bytes.length > width) throw new RangeError("Tar header text is too long: " + text);
  header.set(bytes, offset);
}

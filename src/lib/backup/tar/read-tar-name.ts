// The entry name: text up to the first NUL in the 100-byte name field.
export function readTarName(header: Uint8Array): string {
  const field = header.subarray(0, 100);
  const end = field.indexOf(0);
  return Buffer.from(end === -1 ? field : field.subarray(0, end)).toString("utf8");
}

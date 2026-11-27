// The first eight bytes of every Oakcloud backup file.
export const OAKBACKUP_MAGIC = new TextEncoder().encode("OAKBAK01");

export function startsWithOakbackupMagic(bytes: Uint8Array): boolean {
  if (bytes.byteLength < OAKBACKUP_MAGIC.byteLength) return false;
  return OAKBACKUP_MAGIC.every((byte, index) => bytes[index] === byte);
}

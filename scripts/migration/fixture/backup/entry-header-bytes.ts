// Header of one entry in the decompressed stream (Oakcloud's layout): name length u32 BE, name, data length u64 BE.
export function entryHeaderBytes(name: string, size: number): Buffer {
  const nameBytes = Buffer.from(name, "utf8");
  const header = Buffer.alloc(4 + nameBytes.length + 8);
  header.writeUInt32BE(nameBytes.length, 0);
  nameBytes.copy(header, 4);
  header.writeBigUInt64BE(BigInt(size), 4 + nameBytes.length);
  return header;
}

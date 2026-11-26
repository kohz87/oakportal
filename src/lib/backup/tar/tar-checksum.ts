const CHECKSUM_OFFSET = 148;
const CHECKSUM_WIDTH = 8;
const SPACE = 0x20;

// The header checksum: the sum of every header byte, with the checksum field itself counted as spaces.
export function tarChecksum(header: Uint8Array): number {
  let sum = 0;
  for (let i = 0; i < header.length; i++) {
    const inChecksumField = i >= CHECKSUM_OFFSET && i < CHECKSUM_OFFSET + CHECKSUM_WIDTH;
    sum += inChecksumField ? SPACE : header[i]!;
  }
  return sum;
}

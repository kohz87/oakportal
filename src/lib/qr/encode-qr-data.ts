import { appendBits } from "./append-bits";
import { DATA_CODEWORDS, MAX_BYTE_PAYLOAD } from "./qr-constants";

// The data codewords of a byte-mode QR code for the value, padded to capacity. Throws when the value is over 106 UTF-8 bytes.
export function encodeQrData(value: string): number[] {
  const bytes = [...new TextEncoder().encode(value)];
  if (bytes.length > MAX_BYTE_PAYLOAD) {
    throw new Error(`Verification URL is too long for the certificate QR code (${bytes.length} bytes)`);
  }

  const bits: number[] = [];
  appendBits(bits, 0b0100, 4); // Byte mode.
  appendBits(bits, bytes.length, 8); // Version 1-9 byte-count field.
  bytes.forEach((byte) => appendBits(bits, byte, 8));

  const capacityBits = DATA_CODEWORDS * 8;
  const terminatorLength = Math.min(4, capacityBits - bits.length);
  for (let i = 0; i < terminatorLength; i += 1) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let bit = 0; bit < 8; bit += 1) {
      byte = (byte << 1) | bits[i + bit];
    }
    codewords.push(byte);
  }

  const padBytes = [0xec, 0x11];
  let padIndex = 0;
  while (codewords.length < DATA_CODEWORDS) {
    codewords.push(padBytes[padIndex % padBytes.length]);
    padIndex += 1;
  }

  return codewords;
}

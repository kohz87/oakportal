import { describe, expect, it } from "vitest";
import { quickXorHash } from "./quick-xor-hash";

// Microsoft's page gives no test vector, so these are worked out by hand from its algorithm (20-byte block, byte i at bit i*11 mod 160, the length
// as 8 little-endian bytes xored into bytes 12 to 19), written as the 20 bytes and then base64.
const block = (bytes: Record<number, number>) => {
  const out = new Uint8Array(20);
  for (const [at, value] of Object.entries(bytes)) out[Number(at)] = value;
  return Buffer.from(out).toString("base64");
};

describe("quickXorHash", () => {
  it("is twenty zero bytes for nothing", () => {
    expect(quickXorHash(new Uint8Array())).toBe(block({}));
  });

  it("puts one byte at bit 0 and its length in byte 12", () => {
    expect(quickXorHash(new Uint8Array([0x01]))).toBe(block({ 0: 0x01, 12: 0x01 }));
  });

  it("moves the second byte 11 bits along (byte 1, bit 3)", () => {
    expect(quickXorHash(new Uint8Array([0xff, 0x01]))).toBe(block({ 0: 0xff, 1: 0x08, 12: 0x02 }));
  });

  it("wraps round the end of the 160 bits: the byte at bit 154 spills into byte 0", () => {
    const data = new Uint8Array(15);
    data[14] = 0xff;
    // 14 * 11 = 154 = byte 19, bit 2: 0xff << 2 = 0x3fc, so byte 19 gets 0xfc and byte 0 gets 0x03. The length 15 goes in byte 12.
    expect(quickXorHash(data)).toBe(block({ 19: 0xfc, 0: 0x03, 12: 0x0f }));
  });

  it("starts the pattern over after 160 bytes and puts a longer length in several bytes", () => {
    const data = new Uint8Array(300);
    data[160] = 0x81; // 160 * 11 mod 160 = 0, the same place as byte 0
    // 300 = 0x012c: byte 12 gets 0x2c, byte 13 gets 0x01.
    expect(quickXorHash(data)).toBe(block({ 0: 0x81, 12: 0x2c, 13: 0x01 }));
  });

  it("differs for different bytes of the same size", () => {
    expect(quickXorHash(new Uint8Array(100).fill(1))).not.toBe(quickXorHash(new Uint8Array(100).fill(2)));
  });
});

import { describe, expect, it } from "vitest";
import { readCfbKind } from "./read-cfb-kind";

const SIGNATURE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];

// A made-up compound file: the signature, zero fill, and one directory entry at 512 per name, each name UTF-16LE.
function cfb(names: string[], entryAt = 512): Uint8Array {
  const bytes = new Uint8Array(entryAt + 128 * names.length + 128);
  bytes.set(SIGNATURE, 0);
  names.forEach((name, index) => {
    const at = entryAt + 128 * index;
    for (let i = 0; i < name.length; i++) {
      bytes[at + 2 * i] = name.charCodeAt(i);
    }
    bytes[at + 64] = (name.length + 1) * 2;
  });
  return bytes;
}

describe("readCfbKind", () => {
  it("finds a WordDocument stream", () => {
    expect(readCfbKind(cfb(["Root Entry", "WordDocument"]))).toBe("doc");
  });

  it("finds a Workbook or Book stream", () => {
    expect(readCfbKind(cfb(["Workbook"]))).toBe("xls");
    expect(readCfbKind(cfb(["Book"]))).toBe("xls");
  });

  it("gives null when no known stream is there", () => {
    expect(readCfbKind(cfb(["Root Entry", "Other"]))).toBeNull();
  });

  it("ignores a name that is not aligned to a directory entry", () => {
    const bytes = cfb([], 512);
    bytes.set([0x57, 0x00, 0x6f, 0x00, 0x72, 0x00, 0x6b, 0x00, 0x62, 0x00, 0x6f, 0x00, 0x6f, 0x00, 0x6b, 0x00, 0x00, 0x00], 600);
    bytes[600 + 64] = 18;
    expect(readCfbKind(bytes)).toBeNull();
  });

  it("gives null for a file shorter than the header", () => {
    expect(readCfbKind(new Uint8Array(100))).toBeNull();
  });

  it("follows the header's directory pointer into a large file, past the first 4 MB", () => {
    const sector = 9000; // (9000 + 1) * 512 is about 4.6 MB
    const bytes = new Uint8Array((sector + 1) * 512 + 512);
    bytes.set(SIGNATURE, 0);
    bytes[48] = sector & 255;
    bytes[49] = sector >> 8;
    const at = (sector + 1) * 512;
    "WordDocument".split("").forEach((letter, i) => {
      bytes[at + 128 + 2 * i] = letter.charCodeAt(0);
    });
    bytes[at + 128 + 64] = 26;
    expect(readCfbKind(bytes)).toBe("doc");
  });

  it("does not take a name that sits far past the directory", () => {
    const bytes = new Uint8Array(512 + 128 * 700);
    bytes.set(SIGNATURE, 0);
    const at = 512 + 128 * 650;
    "WordDocument".split("").forEach((letter, i) => {
      bytes[at + 2 * i] = letter.charCodeAt(0);
    });
    bytes[at + 64] = 26;
    expect(readCfbKind(bytes)).toBeNull();
  });
});

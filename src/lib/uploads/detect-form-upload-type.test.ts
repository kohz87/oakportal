import { describe, expect, it } from "vitest";
import { detectFormUploadType } from "./detect-form-upload-type";

describe("detectFormUploadType", () => {
  // Made-up bytes for each case below.
  const bytes = (text: string) => new TextEncoder().encode(text);
  // A made-up compound file with one directory entry named as given (for the doc and xls cases).
  const cfb = (name: string): Uint8Array => {
    const data = new Uint8Array(1024);
    data.set([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1], 0);
    for (let i = 0; i < name.length; i++) data[512 + 2 * i] = name.charCodeAt(i);
    data[512 + 64] = (name.length + 1) * 2;
    return data;
  };

  it("reads a PDF header", async () => {
    expect(await detectFormUploadType(bytes("%PDF-1.4\n%made-up\n"), "x.pdf")).toBe("application/pdf");
  });

  it("reads a PNG header", async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0]);
    expect(await detectFormUploadType(png, "x.png")).toBe("image/png");
  });

  it("reads a JPEG header", async () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
    expect(await detectFormUploadType(jpeg, "x.jpg")).toBe("image/jpeg");
  });

  it("reads a HEIC header as image/heic", async () => {
    const heic = new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63, 0, 0, 0, 0, 0x6d, 0x69, 0x66, 0x31, 0x68, 0x65, 0x69, 0x63]);
    expect(await detectFormUploadType(heic, "photo.heic")).toBe("image/heic");
  });

  it("gives null for a compound file with no known stream", async () => {
    expect(await detectFormUploadType(cfb("Other"), "x.doc")).toBeNull();
  });

  it("reads a compound file with a WordDocument stream as Word (older)", async () => {
    expect(await detectFormUploadType(cfb("WordDocument"), "x.doc")).toBe("application/msword");
  });

  it("reads plain CSV text with a .csv name as CSV", async () => {
    expect(await detectFormUploadType(bytes("a,b\n1,2\n"), "data.csv")).toBe("text/csv");
  });

  it("refuses the same CSV text under a .txt name", async () => {
    expect(await detectFormUploadType(bytes("a,b\n1,2\n"), "data.txt")).toBeNull();
  });

  it("refuses text with a NUL byte", async () => {
    expect(await detectFormUploadType(new Uint8Array([0x61, 0x00, 0x62]), "data.csv")).toBeNull();
  });

  it("refuses random bytes", async () => {
    expect(await detectFormUploadType(new Uint8Array([0x12, 0x34, 0x56, 0x78, 0x9a, 0xbc, 0xde, 0xf0]), "x.bin")).toBeNull();
  });

  it("refuses a zip that is not a Word or Excel file", async () => {
    const zip = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(await detectFormUploadType(zip, "x.zip")).toBeNull();
  });
});

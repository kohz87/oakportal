import { describe, expect, it } from "vitest";
import { checkSignaturePng } from "./check-signature-png";

// Builds a data URL holding only the signature header bytes (IHDR), optionally padded to a size.
function pngUrl(options: { width?: number; height?: number; colour?: number; magic?: boolean; padTo?: number } = {}): string {
  const bytes = new Uint8Array(Math.max(options.padTo ?? 0, 33));
  const magic = options.magic === false ? [0, 0, 0, 0, 0, 0, 0, 0] : [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  bytes.set(magic, 0);
  const view = new DataView(bytes.buffer);
  view.setUint32(8, 13);
  bytes.set([0x49, 0x48, 0x44, 0x52], 12);
  view.setUint32(16, options.width ?? 600);
  view.setUint32(20, options.height ?? 180);
  bytes.set([8, options.colour ?? 6, 0, 0, 0], 24);
  return "data:image/png;base64," + Buffer.from(bytes).toString("base64");
}

describe("checkSignaturePng", () => {
  it("accepts a valid 8-bit RGBA header within the size limits", () => {
    expect(checkSignaturePng(pngUrl())).toBeNull();
  });

  it("refuses a JPEG prefix with the could-not-be-read message", () => {
    expect(checkSignaturePng("data:image/jpeg;base64,AAAA")).toBe("The picture could not be read.");
  });

  it("refuses bytes that are not a PNG", () => {
    expect(checkSignaturePng(pngUrl({ magic: false }))).toBe("The picture could not be read.");
  });

  it("refuses a picture 2001 pixels wide", () => {
    expect(checkSignaturePng(pngUrl({ width: 2001 }))).toBe("The picture could not be used. Draw or type instead.");
  });

  it("refuses a picture that is not RGBA (colour type 2)", () => {
    expect(checkSignaturePng(pngUrl({ colour: 2 }))).toBe("The picture could not be used. Draw or type instead.");
  });

  it("refuses a picture over 512 KB", () => {
    expect(checkSignaturePng(pngUrl({ padTo: 600 * 1024 }))).toBe("The picture is too large. Use a simpler one.");
  });
});

import { describe, expect, it } from "vitest";
import { readSignatureImage, SIGNATURE_IMAGE_MAX_CHARACTERS } from "@/lib/forms/signature-image";

const PNG = "data:image/png;base64,iVBORw0KGgo=";

describe("readSignatureImage", () => {
  it("reads a PNG data URL", () => {
    expect(readSignatureImage(PNG)).toEqual({ mimeType: "image/png", dataUrl: PNG });
  });

  it.each(["data:image/jpeg;base64,/9j/4AAQ", "data:image/jpg;base64,/9j/4AAQ", "DATA:IMAGE/JPEG;BASE64,/9j/4AAQ"])("reads the JPEG form %s", (value) => {
    expect(readSignatureImage(value)?.mimeType).toBe("image/jpeg");
    expect(readSignatureImage(value)?.dataUrl.startsWith("data:image/jpeg;base64,")).toBe(true);
  });

  it.each([
    ["a typed name", "Test Person"],
    ["a WebP image", "data:image/webp;base64,AAAA"],
    ["an SVG image", "data:image/svg+xml;base64,AAAA"],
    ["a text data URL", "data:text/html;base64,AAAA"],
    ["data that is not base64", "data:image/png;base64,not base64!"],
    ["an empty body", "data:image/png;base64,"],
    ["no base64 marker", "data:image/png,AAAA"],
    ["a number", 5],
    ["null", null],
    ["a list", [PNG]],
  ])("does not read %s as an image", (_label, value) => {
    expect(readSignatureImage(value)).toBeNull();
  });

  it("reads an image at the limit and refuses one over it", () => {
    const head = "data:image/png;base64,";
    expect(readSignatureImage(head + "A".repeat(SIGNATURE_IMAGE_MAX_CHARACTERS - head.length))).not.toBeNull();
    expect(readSignatureImage(head + "A".repeat(SIGNATURE_IMAGE_MAX_CHARACTERS - head.length + 1))).toBeNull();
  });
});

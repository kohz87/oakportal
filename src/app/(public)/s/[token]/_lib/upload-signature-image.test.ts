import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// A PNG header the picture checks accept: 600 × 180, 8-bit RGBA, not interlaced.
const validPng = (() => {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const view = new DataView(bytes.buffer);
  view.setUint32(8, 13);
  bytes.set([0x49, 0x48, 0x44, 0x52], 12);
  view.setUint32(16, 600);
  view.setUint32(20, 180);
  bytes.set([8, 6, 0, 0, 0], 24);
  return "data:image/png;base64," + Buffer.from(bytes).toString("base64");
})();

// A canvas whose pixels are all white (blank) or all ink (dark), chosen per test.
const pixels = vi.hoisted(() => ({ alpha: 255, colour: 0 }));
const fakeCanvas = () => {
  const data = new Uint8ClampedArray(600 * 180 * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i + 1] = data[i + 2] = pixels.colour;
    data[i + 3] = pixels.alpha;
  }
  return {
    width: 0,
    height: 0,
    getContext: () => ({
      drawImage: () => undefined,
      getImageData: () => ({ data }),
      putImageData: () => undefined,
    }),
    toDataURL: () => validPng,
  };
};

function file(type: string, size = 1000): File {
  return { type, size } as unknown as File;
}

describe("uploadSignatureImage", () => {
  beforeEach(() => {
    pixels.alpha = 255;
    pixels.colour = 0;
    vi.stubGlobal("document", { createElement: fakeCanvas });
    vi.stubGlobal("createImageBitmap", async () => ({ width: 400, height: 120, close: () => undefined }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("refuses a type other than PNG or JPEG", async () => {
    const { uploadSignatureImage } = await import("./upload-signature-image");
    await expect(uploadSignatureImage(file("image/gif"))).rejects.toThrow("Choose a PNG or JPEG image.");
  });

  it("refuses a file over 10 MB", async () => {
    const { uploadSignatureImage } = await import("./upload-signature-image");
    await expect(uploadSignatureImage(file("image/png", 11 * 1024 * 1024))).rejects.toThrow("The image is too large. Choose one under 10 MB.");
  });

  it("refuses a picture with no ink", async () => {
    pixels.alpha = 0;
    const { uploadSignatureImage } = await import("./upload-signature-image");
    await expect(uploadSignatureImage(file("image/jpeg"))).rejects.toThrow("The image looks blank. Choose a darker one.");
  });

  it("removes a white background, so an all-white picture counts as blank", async () => {
    pixels.colour = 255;
    const { uploadSignatureImage } = await import("./upload-signature-image");
    await expect(uploadSignatureImage(file("image/jpeg"))).rejects.toThrow("The image looks blank. Choose a darker one.");
  });

  it("returns the picture when it has ink", async () => {
    const { uploadSignatureImage } = await import("./upload-signature-image");
    await expect(uploadSignatureImage(file("image/png"))).resolves.toBe(validPng);
  });
});

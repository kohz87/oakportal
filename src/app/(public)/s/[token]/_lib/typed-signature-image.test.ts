import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const fontState = vi.hoisted(() => ({ loaded: true }));
vi.mock("@/app/(staff)/profile/signature/_lib/signature-font-loaded", () => ({
  signatureFontLoaded: async () => fontState.loaded,
}));
vi.mock("@/lib/ui/read-css-token", () => ({ readCssToken: () => "#1E2A5A" }));

describe("typedSignatureImage", () => {
  const fillText = vi.fn();
  beforeEach(() => {
    fillText.mockClear();
    vi.stubGlobal("document", {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => ({ measureText: (text: string) => ({ width: text.length * 10 }), fillText }),
        toDataURL: () => "data:image/png;base64,FAKE",
      }),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("gives nothing when the script font is not loaded", async () => {
    fontState.loaded = false;
    const { typedSignatureImage } = await import("./typed-signature-image");
    expect(await typedSignatureImage("Kopi Lane", "Signature Script")).toBeNull();
    expect(fillText).not.toHaveBeenCalled();
  });

  it("draws the typed text and returns the picture when the font is loaded", async () => {
    fontState.loaded = true;
    const { typedSignatureImage } = await import("./typed-signature-image");
    expect(await typedSignatureImage("Kopi Lane", "Signature Script")).toBe("data:image/png;base64,FAKE");
    expect(fillText.mock.calls[0]![0]).toBe("Kopi Lane");
  });
});

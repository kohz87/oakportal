import { afterEach, describe, expect, it, vi } from "vitest";
import { FONT_NOT_LOADED, renderTypedSignature } from "./render-typed-signature";

const FAMILY = '__signature_abc, __signature_Fallback_abc, "Mrs Saint Delafield", cursive';

function stubBrowser(face: { family: string; status: string; load: () => Promise<unknown> } | null) {
  const context = { fillText: vi.fn(), font: "", fillStyle: "", textAlign: "", textBaseline: "" };
  const canvas = { width: 0, height: 0, getContext: () => context, toDataURL: () => "data:image/png;base64,AAA" };
  vi.stubGlobal("document", {
    createElement: () => canvas,
    fonts: new Set(face ? [face] : []),
  });
  return context;
}

afterEach(() => vi.unstubAllGlobals());

describe("renderTypedSignature", () => {
  it("draws once the signature face has loaded", async () => {
    const face = { family: "__signature_abc", status: "unloaded", load: async () => { face.status = "loaded"; } };
    const context = stubBrowser(face);
    await expect(renderTypedSignature("Mei Ling Tan", FAMILY)).resolves.toBe("data:image/png;base64,AAA");
    expect(context.fillText).toHaveBeenCalled();
  });

  it("refuses to draw when the face fails to load", async () => {
    const face = { family: "__signature_abc", status: "error", load: async () => { throw new Error("network"); } };
    const context = stubBrowser(face);
    await expect(renderTypedSignature("Mei Ling Tan", FAMILY)).rejects.toThrow(FONT_NOT_LOADED);
    expect(context.fillText).not.toHaveBeenCalled();
  });

  it("refuses to draw when no face exists for the family", async () => {
    stubBrowser(null);
    await expect(renderTypedSignature("Mei Ling Tan", FAMILY)).rejects.toThrow(FONT_NOT_LOADED);
  });

  it("gives up after the timeout when the face never settles", async () => {
    vi.useFakeTimers();
    const face = { family: "__signature_abc", status: "loading", load: () => new Promise<void>(() => undefined) };
    stubBrowser(face);
    const result = renderTypedSignature("Mei Ling Tan", FAMILY);
    const assertion = expect(result).rejects.toThrow(FONT_NOT_LOADED);
    await vi.advanceTimersByTimeAsync(6000);
    await assertion;
    vi.useRealTimers();
  });
});

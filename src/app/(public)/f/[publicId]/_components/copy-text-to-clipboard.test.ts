import { afterEach, describe, expect, it, vi } from "vitest";
import { copyTextToClipboard } from "./copy-text-to-clipboard";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("copyTextToClipboard", () => {
  it("resolves true when the clipboard accepts the text", async () => {
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    await expect(copyTextToClipboard("https://example.test/f/abc")).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith("https://example.test/f/abc");
  });

  it("resolves false when the clipboard refuses", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: async () => Promise.reject(new Error("denied")) } });
    await expect(copyTextToClipboard("x")).resolves.toBe(false);
  });

  it("resolves false when there is no clipboard", async () => {
    vi.stubGlobal("navigator", {});
    await expect(copyTextToClipboard("x")).resolves.toBe(false);
  });
});

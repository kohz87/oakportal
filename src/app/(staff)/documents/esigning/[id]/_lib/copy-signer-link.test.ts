import { describe, expect, it, vi } from "vitest";
import { copySignerLink } from "./copy-signer-link";

const NAME = "Mei Ling Tan";
// A made-up address: a real signing link is never written into a test.
const FAKE_URL = "https://sign.example.test/fake-link";

describe("copying one signer's link", () => {
  it("says the link was copied, naming the signer, once the clipboard accepted it", async () => {
    const copy = vi.fn(async () => true);
    const result = await copySignerLink({ name: NAME, fetchLink: async () => ({ ok: true, url: FAKE_URL }), copy });
    expect(copy).toHaveBeenCalledWith(FAKE_URL);
    expect(result).toEqual({ toast: "Link for " + NAME + " copied", error: null, manualUrl: null });
  });

  it("gives the link back to show selected, and never says copied, when the clipboard refuses", async () => {
    const result = await copySignerLink({ name: NAME, fetchLink: async () => ({ ok: true, url: FAKE_URL }), copy: async () => false });
    expect(result.manualUrl).toBe(FAKE_URL);
    expect(result.toast).toContain(NAME);
    expect(result.toast).not.toContain("copied");
  });

  it("reports a failed fetch and never touches the clipboard", async () => {
    const copy = vi.fn(async () => true);
    const result = await copySignerLink({ name: NAME, fetchLink: async () => ({ ok: false, error: "No link." }), copy });
    expect(copy).not.toHaveBeenCalled();
    expect(result).toEqual({ toast: null, error: "No link.", manualUrl: null });
  });
});

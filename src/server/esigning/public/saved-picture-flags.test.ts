import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { encodeRgbaPng } from "./encode-rgba-png";
import { normaliseSignaturePng } from "./normalise-signature-png";
import { savedPictureFlags } from "./saved-picture-flags";

const sha = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const picture = (red: number) => {
  const rgba = new Uint8Array(40 * 20 * 4);
  for (let i = 0; i < rgba.length; i += 4) {
    rgba[i] = red;
    rgba[i + 1] = 40;
    rgba[i + 2] = 160;
    rgba[i + 3] = 255;
  }
  return encodeRgbaPng(40, 20, rgba);
};

describe("savedPictureFlags", () => {
  const saved = picture(20);
  const specimen = { signature: { sha256: sha(normaliseSignaturePng(saved)) }, initials: null };

  it("flags the signature when the submitted picture is the saved one", () => {
    expect(savedPictureFlags(specimen, { signature: normaliseSignaturePng(saved), initials: null })).toEqual({ savedSignature: true });
  });

  it("does not flag a different picture", () => {
    expect(savedPictureFlags(specimen, { signature: normaliseSignaturePng(picture(200)), initials: null })).toEqual({});
  });

  it("does not flag when either side has no picture", () => {
    expect(savedPictureFlags({ signature: null, initials: null }, { signature: normaliseSignaturePng(saved), initials: null })).toEqual({});
    expect(savedPictureFlags(specimen, { signature: null, initials: null })).toEqual({});
  });

  it("flags initials on their own", () => {
    const initials = picture(90);
    const both = { signature: specimen.signature, initials: { sha256: sha(normaliseSignaturePng(initials)) } };
    expect(savedPictureFlags(both, { signature: null, initials: normaliseSignaturePng(initials) })).toEqual({ savedInitials: true });
  });

  it("gives the same bytes when a drawn picture is normalised again, so the flag survives a saved draft", () => {
    const once = normaliseSignaturePng(saved);
    expect(sha(normaliseSignaturePng(once))).toBe(sha(once));
  });
});

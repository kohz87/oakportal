import { describe, expect, it } from "vitest";
import { maskIdText } from "./mask-id-text";

describe("maskIdText", () => {
  it("masks an NRIC-shaped number, keeping the first letter and the last four characters", () => {
    const out = maskIdText("NRIC S1234567A on file");
    expect(out).not.toContain("S1234567A");
    expect(out).toContain("567A");
  });

  it("changes nothing when masked twice", () => {
    const once = maskIdText("NRIC S1234567A");
    expect(maskIdText(once)).toBe(once);
  });

  it("returns a base64 image data URL unchanged, even when its text holds an NRIC-shaped run", () => {
    const dataUrl = "data:image/png;base64,iVBORw0KGgoS1234567A";
    expect(maskIdText(dataUrl)).toBe(dataUrl);
    const jpeg = "data:image/jpeg;base64,/9j/4AAQS1234567A";
    expect(maskIdText(jpeg)).toBe(jpeg);
  });

  it("masks an ID number even when the text starts like an image data URL", () => {
    for (const text of ["data:image/ S1234567A", "data:image/png S1234567A", "data:image/png;base64, S1234567A", "data:image/png;base64,AAAA S1234567A", "data:image/png;base64,S1234567A", "data:image/jpeg;base64,S1234567A"]) {
      expect(maskIdText(text)).not.toContain("S1234567A");
    }
  });
});

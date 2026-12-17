import { describe, expect, it } from "vitest";
import { certificateSignerHeading } from "./certificate-signer-heading";

describe("certificateSignerHeading", () => {
  it("leaves out a role that only repeats the kind, whatever its capitals", () => {
    expect(certificateSignerHeading("Mei Ling Tan", "Signer", "SIGNER")).toBe("Mei Ling Tan · signer");
    expect(certificateSignerHeading("Mei Ling Tan", " SIGNER ", "SIGNER")).toBe("Mei Ling Tan · signer");
  });

  // The certificate passes text wrapped in direction isolates.
  it("sees the repeat through the direction marks the certificate adds", () => {
    expect(certificateSignerHeading("\u2068Mei\u2069", "\u2068Signer\u2069", "SIGNER")).toBe("\u2068Mei\u2069 · signer");
  });

  it("keeps a role that says something else, and works without one", () => {
    expect(certificateSignerHeading("Mei Ling Tan", "Director", "SIGNER")).toBe("Mei Ling Tan (Director) · signer");
    expect(certificateSignerHeading("Mei Ling Tan", null, "SIGNER")).toBe("Mei Ling Tan · signer");
  });

  it("says CC once for a CC person with no name", () => {
    expect(certificateSignerHeading("\u2068CC\u2069", null, "CC")).toBe("\u2068CC\u2069");
  });

});

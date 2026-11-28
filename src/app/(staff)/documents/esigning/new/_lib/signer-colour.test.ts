import { describe, expect, it } from "vitest";
import { signerColour } from "./signer-colour";

describe("signerColour", () => {
  it("gives the first signer the first mockup colour", () => {
    expect(signerColour(0)).toBe("var(--signer-0)");
  });

  it("repeats after six signers", () => {
    expect(signerColour(6)).toBe(signerColour(0));
  });
});

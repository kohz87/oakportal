import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SignatureRuleNote } from "./SignatureRuleNote";

describe("SignatureRuleNote", () => {
  it("states the signature rule and that initials never replace a signature", () => {
    const html = renderToStaticMarkup(<SignatureRuleNote />);
    expect(html).toContain("needs a Signature field");
    expect(html).toContain("nobody signs cannot be included yet");
    expect(html).toContain("never instead of one");
  });
});

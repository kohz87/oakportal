import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SignatureRuleNote } from "./SignatureRuleNote";

describe("SignatureRuleNote", () => {
  it("states the signature rule and that initials never replace a signature", () => {
    const html = renderToStaticMarkup(<SignatureRuleNote />);
    expect(html).toContain("needs at least one Signature field");
    expect(html).toContain("every document needs one");
    expect(html).toContain("only the documents that hold their fields");
    expect(html).toContain("never instead of one");
  });
});

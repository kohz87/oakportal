import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SignatureRuleNote } from "./SignatureRuleNote";

describe("SignatureRuleNote", () => {
  it("states the rule in one line on the documents step", () => {
    expect(renderToStaticMarkup(<SignatureRuleNote brief />)).toContain("Every signer and every document needs a Signature field (step 3).");
  });

  it("says nothing otherwise", () => {
    expect(renderToStaticMarkup(<SignatureRuleNote />)).toBe("");
  });
});

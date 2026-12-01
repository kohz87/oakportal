import { describe, expect, it } from "vitest";
import { noPdfText } from "./no-pdf-text";

describe("noPdfText", () => {
  it("never tells staff to generate a document that is finalized or signed", () => {
    expect(noPdfText(false)).not.toMatch(/generate/i);
  });
  it("tells staff how to make a draft's PDF", () => {
    expect(noPdfText(true)).toMatch(/Generate documents/);
  });
});

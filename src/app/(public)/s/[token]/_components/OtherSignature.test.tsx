import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { OtherMark } from "../_lib/signing-model";
import { OtherSignature } from "./OtherSignature";

const A4 = { width: 595, height: 842 };

describe("OtherSignature", () => {
  const mark: Extract<OtherMark, { imageUrl: string }> = {
    key: "f-ravi",
    documentId: "d1",
    page: 1,
    x: 0.1,
    y: 0.2,
    width: 0.3,
    height: 0.1,
    kind: "signature",
    signerName: "Ravi Kumar",
    imageUrl: "/s/tok/signatures/f-ravi",
  };

  it("shows the picture with the signer's name, read-only", () => {
    const html = renderToStaticMarkup(<OtherSignature mark={mark} size={A4} />);
    expect(html).toContain('class="sgn-other"');
    expect(html).toContain('src="/s/tok/signatures/f-ravi"');
    expect(html).toContain('alt="Signature of Ravi Kumar"');
    expect(html).toContain("<figcaption>Ravi Kumar</figcaption>");
    expect(html).not.toContain("<button");
  });

  it("says Initials of for initials", () => {
    const html = renderToStaticMarkup(<OtherSignature mark={{ ...mark, kind: "initials" }} size={A4} />);
    expect(html).toContain('alt="Initials of Ravi Kumar"');
  });

  it("places the box by its fractions of the page", () => {
    const html = renderToStaticMarkup(<OtherSignature mark={mark} size={A4} />);
    expect(html).toContain("left:10%");
    expect(html).toContain("top:20%");
    expect(html).toContain("width:30%");
  });

  it("says who filled in the words, read-only and without a name of the box", () => {
    const words: OtherMark = { key: "f-fee", documentId: "d1", page: 1, x: 0.1, y: 0.2, width: 0.3, height: 0.1, signerName: "Ravi Kumar", kind: "text", text: "S$5,000" };
    const html = renderToStaticMarkup(<OtherSignature mark={words} size={A4} />);
    expect(html).toContain("Filled in by Ravi Kumar: S$5,000");
    expect(html).toContain("sgn-other-text");
    expect(html).not.toMatch(/<(button|input|img|a)\b/);
  });
});

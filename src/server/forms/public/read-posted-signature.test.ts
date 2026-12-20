import { describe, expect, it } from "vitest";
import { readPostedSignature } from "./read-posted-signature";

const PNG_HEAD = "data:image/png;base64,";

function post(pairs: [string, string][]): FormData {
  const form = new FormData();
  for (const [name, value] of pairs) form.append(name, value);
  return form;
}

describe("readPostedSignature", () => {
  it("typed name wins over an image", () => {
    const form = post([["answer:SIG", "Made Up"], ["signature-image:SIG", PNG_HEAD + "AAAA"]]);
    expect(readPostedSignature(form, "SIG")).toBe("Made Up");
  });

  it("the image is used when the typed box is blank", () => {
    const form = post([["answer:SIG", "  "], ["signature-image:SIG", PNG_HEAD + "AAAA"]]);
    expect(readPostedSignature(form, "SIG")).toBe(PNG_HEAD + "AAAA");
  });

  it("a data URL over 5000 characters is not clipped", () => {
    const image = PNG_HEAD + "A".repeat(6000);
    expect(readPostedSignature(post([["signature-image:SIG", image]]), "SIG")).toBe(image);
  });

  it("an image over the cap is dropped", () => {
    const image = PNG_HEAD + "A".repeat(770_000);
    expect(readPostedSignature(post([["signature-image:SIG", image]]), "SIG")).toBe("");
  });

  it("a non-image text in the image input is ignored", () => {
    expect(readPostedSignature(post([["signature-image:SIG", "hello there"]]), "SIG")).toBe("");
  });
});

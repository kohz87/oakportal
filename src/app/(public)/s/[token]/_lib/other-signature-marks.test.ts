import { describe, expect, it } from "vitest";
import type { OtherSignatureRow } from "@/server/esigning/public/load-other-signatures";
import { otherSignatureMarks } from "./other-signature-marks";

type PictureRow = Extract<OtherSignatureRow, { imageFileId: string }>;
const row = (over: Partial<PictureRow>): PictureRow => ({
  fieldId: "f1",
  documentId: "d1",
  pageNumber: 1,
  xPercent: 0.1,
  yPercent: 0.2,
  widthPercent: 0.3,
  heightPercent: 0.1,
  kind: "signature",
  signerName: "Ravi Kumar",
  imageFileId: "stored-file-secret",
  ...over,
});

describe("otherSignatureMarks", () => {
  it("gives two fields that share one image the same picture URL", () => {
    const marks = otherSignatureMarks([row({ fieldId: "f1" }), row({ fieldId: "f2", pageNumber: 2 })], "tok");
    expect(marks[0]).toMatchObject({ imageUrl: "/s/tok/signatures/f1" });
    expect(marks[1]).toMatchObject({ imageUrl: "/s/tok/signatures/f1" });
    expect(marks[1]!.key).toBe("f2");
  });

  it("never sends the storage id to the browser", () => {
    const marks = otherSignatureMarks([row({})], "tok");
    expect(JSON.stringify(marks)).not.toContain("stored-file-secret");
  });

  it("keeps the fractions and the signer's name", () => {
    const [mark] = otherSignatureMarks([row({})], "tok");
    expect(mark).toMatchObject({ x: 0.1, y: 0.2, width: 0.3, height: 0.1, kind: "signature", signerName: "Ravi Kumar", page: 1 });
  });

  it("gives the words of a box as they are, with no picture address", () => {
    const words: OtherSignatureRow = { fieldId: "f3", documentId: "d1", pageNumber: 1, xPercent: 0.1, yPercent: 0.2, widthPercent: 0.3, heightPercent: 0.1, signerName: "Ravi Kumar", kind: "text", text: "S$5,000" };
    const [mark] = otherSignatureMarks([words], "tok");
    expect(mark).toMatchObject({ kind: "text", text: "S$5,000", signerName: "Ravi Kumar" });
    expect(mark).not.toHaveProperty("imageUrl");
  });
});

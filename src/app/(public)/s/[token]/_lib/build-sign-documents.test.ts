import { describe, expect, it, vi } from "vitest";
import type { SigningDocumentView, SigningFieldView } from "@/server/esigning/public/load-signing-session";
import { buildSignDocuments } from "./build-sign-documents";

function field(over: Partial<SigningFieldView>): SigningFieldView {
  return {
    id: "f",
    type: "TEXT",
    pageNumber: 1,
    xPercent: 0.1,
    yPercent: 0.1,
    widthPercent: 0.2,
    heightPercent: 0.05,
    label: null,
    required: true,
    value: null,
    hasSignature: false,
    ...over,
  };
}

const doc = (fields: SigningFieldView[]): SigningDocumentView => ({ id: "d1", fileName: "Share transfer.pdf", pageCount: 2, fields });

describe("buildSignDocuments", () => {
  it("puts two fields given out of order back in reading order, top to bottom", () => {
    const [built] = buildSignDocuments(
      [
        doc([
          field({ id: "low", label: "Company", yPercent: 0.6 }),
          field({ id: "high", label: "Title", yPercent: 0.2 }),
        ]),
      ],
      () => "/u",
      "12 Dec 2026",
    );
    expect(built!.fields.map((f) => f.id)).toEqual(["high", "low"]);
  });

  it("numbers two unlabelled signature fields on one page as Signature 1 and Signature 2", () => {
    const [built] = buildSignDocuments(
      [
        doc([
          field({ id: "s1", type: "SIGNATURE", label: null, yPercent: 0.2 }),
          field({ id: "s2", type: "SIGNATURE", label: null, yPercent: 0.5 }),
        ]),
      ],
      () => "/u",
      "12 Dec 2026",
    );
    expect(built!.fields.map((f) => f.name)).toEqual(["Signature 1", "Signature 2"]);
  });

  it("shows today's date as the value of a date field", () => {
    const [built] = buildSignDocuments([doc([field({ id: "date", type: "DATE_SIGNED", value: "old" })])], () => "/u", "12 Dec 2026");
    expect(built!.fields[0]!.value).toBe("12 Dec 2026");
  });

  it("asks for each document's file URL once and keeps the coordinates as fractions", () => {
    const fileUrl = vi.fn((id: string) => "/s/t/documents/" + id + "/file");
    const built = buildSignDocuments([doc([field({ id: "a", xPercent: 0.25 })]), { ...doc([]), id: "d2" }], fileUrl, "x");
    expect(fileUrl.mock.calls.map((call) => call[0])).toEqual(["d1", "d2"]);
    expect(built[0]!.fileUrl).toBe("/s/t/documents/d1/file");
    expect(built[0]!.fields[0]!.x).toBe(0.25);
    expect(built[0]!.fields[0]!.documentName).toBe("Share transfer.pdf");
  });
});

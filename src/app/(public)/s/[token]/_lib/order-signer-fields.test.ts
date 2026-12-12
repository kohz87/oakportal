import { describe, expect, it } from "vitest";
import type { SigningDocumentView, SigningFieldView } from "@/server/esigning/public/load-signing-session";
import { orderSignerFields } from "./order-signer-fields";

function field(id: string, over: Partial<SigningFieldView>): SigningFieldView {
  return {
    id,
    type: "TEXT",
    pageNumber: 1,
    xPercent: 0.1,
    yPercent: 0.1,
    widthPercent: 0.2,
    heightPercent: 0.05,
    label: null,
    required: false,
    value: null,
    hasSignature: false,
    ...over,
  };
}

const doc = (fields: SigningFieldView[]): SigningDocumentView => ({ id: "doc-1", fileName: "Share transfer.pdf", pageCount: 2, fields });

describe("orderSignerFields", () => {
  it("sorts by page, then top to bottom, then left to right, whatever the placement order", () => {
    const out = orderSignerFields([
      doc([
        field("p2", { pageNumber: 2, yPercent: 0.1, xPercent: 0.1, label: "Second page" }),
        field("p1-low", { pageNumber: 1, yPercent: 0.6, xPercent: 0.1, label: "Low" }),
        field("p1-right", { pageNumber: 1, yPercent: 0.2, xPercent: 0.5, label: "Right" }),
        field("p1-left", { pageNumber: 1, yPercent: 0.2, xPercent: 0.1, label: "Left" }),
      ]),
    ]);
    expect(out.map((e) => e.id)).toEqual(["p1-left", "p1-right", "p1-low", "p2"]);
  });

  it("numbers two unlabelled TEXT fields on page 1 and names one on page 2 plainly", () => {
    const out = orderSignerFields([
      doc([
        field("a", { pageNumber: 1, yPercent: 0.1 }),
        field("b", { pageNumber: 1, yPercent: 0.5 }),
        field("c", { pageNumber: 2, yPercent: 0.1 }),
      ]),
    ]);
    expect(out.map((e) => e.name)).toEqual(["Text 1", "Text 2", "Text"]);
    expect(out[2]!.where).toBe("Page 2");
    expect(out[0]!.where).toBe("Page 1");
    expect(out[0]!.documentName).toBe("Share transfer.pdf");
  });

  it("keeps a given label as it is", () => {
    const out = orderSignerFields([doc([field("x", { label: "Job title" })])]);
    expect(out[0]!.name).toBe("Job title");
  });
});

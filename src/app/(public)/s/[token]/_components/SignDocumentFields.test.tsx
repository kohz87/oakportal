import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { SigningDocumentView, SigningFieldView } from "@/server/esigning/public/load-signing-session";
import { orderSignerFields } from "../_lib/order-signer-fields";
import { SignDocumentFields } from "./SignDocumentFields";

function field(id: string, over: Partial<SigningFieldView>): SigningFieldView {
  return { id, type: "TEXT", pageNumber: 1, xPercent: 0.1, yPercent: 0.1, widthPercent: 0.2, heightPercent: 0.05, label: null, required: true, value: null, hasSignature: false, ...over };
}

const doc: SigningDocumentView = {
  id: "d",
  fileName: "Share transfer.pdf",
  pageCount: 2,
  fields: [
    field("agree", { type: "CHECKBOX", pageNumber: 2, label: "I agree" }),
    field("job", { label: "Job title" }),
    field("note", { label: "Note", required: false }),
    field("extra", { type: "CHECKBOX", pageNumber: 2, yPercent: 0.5, label: "Newsletter", required: false }),
  ],
};

describe("SignDocumentFields", () => {
  const html = renderToStaticMarkup(<SignDocumentFields doc={doc} entries={orderSignerFields([doc])} problems={[{ fieldId: "job", why: "long" }]} />);

  it("shows each field's name, document and page with a jump to its box, in reading order", () => {
    expect(html).toContain("Job title");
    expect(html).toContain("Page 2 of Share transfer.pdf");
    expect(html).toContain('href="#box-agree"');
    expect(html.indexOf('id="answer-job"')).toBeLessThan(html.indexOf('id="answer-agree"'));
  });

  it("says which boxes are required", () => {
    expect(html).toContain("I agree (required)");
    expect(html).not.toContain("Newsletter (required)");
  });

  it("marks a required text answer, and not an optional one", () => {
    expect(html).toContain("Job title (required)");
    expect(html).not.toContain("Note (required)");
  });

  it("shows the limit and marks the wrong field with the true message, without cutting a paste", () => {
    expect(html).toContain("Up to 500 characters");
    expect(html).toContain("is too long");
    expect(html).toContain('aria-invalid="true"');
    expect(html).not.toContain("maxLength");
  });
});

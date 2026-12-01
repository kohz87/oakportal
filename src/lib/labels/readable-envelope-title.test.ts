import { describe, expect, it } from "vitest";
import { readableEnvelopeTitle } from "./readable-envelope-title";

const createdAt = new Date("2026-12-01T03:00:00Z");
const CODE = "39fa0ed3-334c-4e0a-9d7e-0c2b1a3f4e5d";

describe("readableEnvelopeTitle", () => {
  it("keeps a normal title", () => {
    expect(readableEnvelopeTitle({ title: "Loan agreement", documentNames: ["x.pdf"], companyName: null, createdAt })).toBe("Loan agreement");
  });
  it("reads a code title as its first document", () => {
    expect(readableEnvelopeTitle({ title: CODE, documentNames: ["Loan agreement.pdf"], companyName: "Kopi Lane Holdings Pte. Ltd.", createdAt })).toBe("Loan agreement");
  });
  it("counts the other documents", () => {
    expect(readableEnvelopeTitle({ title: CODE, documentNames: ["Consent letter.docx", "Minutes.pdf", "Share transfer.pdf"], companyName: null, createdAt })).toBe("Consent letter and 2 more");
  });
  it("skips documents that are named by a code too and falls back to company and date", () => {
    expect(readableEnvelopeTitle({ title: CODE, documentNames: [CODE + ".pdf"], companyName: "Kopi Lane Holdings Pte. Ltd.", createdAt })).toBe("Envelope · Kopi Lane Holdings · 1 Dec 2026");
  });
  it("masks an ID number in the document name", () => {
    const shown = readableEnvelopeTitle({ title: CODE, documentNames: ["NRIC S1234567A.pdf", "Minutes.pdf"], companyName: null, createdAt });
    expect(shown).toBe("NRIC S••••567A and 1 more");
    expect(shown).not.toContain("1234567");
    expect(readableEnvelopeTitle({ title: "New envelope", documentNames: ["NRIC_S1234567A.pdf"], companyName: null, createdAt })).not.toContain("1234567");
  });
  it("treats the New envelope placeholder like a code, but keeps it when there is no usable document", () => {
    expect(readableEnvelopeTitle({ title: "New envelope", documentNames: ["Loan agreement.pdf"], companyName: null, createdAt })).toBe("Loan agreement");
    expect(readableEnvelopeTitle({ title: "New envelope", documentNames: [], companyName: "Kopi Lane Holdings Pte. Ltd.", createdAt })).toBe("New envelope");
    expect(readableEnvelopeTitle({ title: "New envelope", documentNames: [CODE + ".pdf"], companyName: null, createdAt })).toBe("New envelope");
  });
  it("falls back to the date alone for an ad hoc envelope with no documents", () => {
    expect(readableEnvelopeTitle({ title: CODE, documentNames: [], companyName: null, createdAt })).toBe("Envelope · 1 Dec 2026");
  });
});

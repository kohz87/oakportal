import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "./envelope-types";
import { issuedMenuItems } from "./issued-menu-items";

const when = new Date("2026-11-20T04:00:00Z");

function envelope(): EnvelopeView {
  return {
    id: "e1",
    documents: [
      { id: "d1", fileName: "Shareholders agreement.pdf" },
      { id: "d2", fileName: "A very long board resolution file name that goes on and on.pdf" },
    ],
    artifacts: [
      { id: "a1", kind: "SIGNED_DOCUMENT", version: 1, byteSize: 2048, createdAt: when, documentId: "d1" },
      { id: "a2", kind: "SIGNED_DOCUMENT", version: 1, byteSize: 4096, createdAt: when, documentId: "d2" },
      { id: "a3", kind: "CERTIFICATE", version: 1, byteSize: 100, createdAt: when, documentId: null },
    ],
  } as unknown as EnvelopeView;
}

describe("issuedMenuItems", () => {
  it("names the document on each signed copy, keeps the end of a long name and gives the full name", () => {
    const items = issuedMenuItems(envelope());
    expect(items[0]?.label).toBe("Signed: Shareholders agreement.pdf");
    expect(items[1]?.label.endsWith("goes on and on.pdf")).toBe(true);
    expect(items[1]?.label).toContain("…");
    expect(items[1]?.fullName).toBe("Signed: A very long board resolution file name that goes on and on.pdf");
  });
  it("leaves the name off a file that belongs to no document", () => {
    expect(issuedMenuItems(envelope())[2]?.label).toBe("Certificate of completion");
  });
  it("offers nothing left over from a failed run", () => {
    expect(issuedMenuItems({ ...envelope(), pdfGenerationStatus: "FAILED" })).toEqual([]);
  });
});

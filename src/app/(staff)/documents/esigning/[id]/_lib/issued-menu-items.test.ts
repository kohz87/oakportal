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
  it("names the document on each signed copy so they can be told apart", () => {
    const items = issuedMenuItems(envelope());
    expect(items[0]?.label).toBe("Signed document · Shareholders agreement.pdf · version 1");
    expect(items[1]?.label).toContain("A very long board resolution file name");
    expect(items[1]?.label.endsWith("… · version 1")).toBe(true);
    expect(items[1]?.title).toContain("A very long board resolution file name that goes on and on.pdf");
  });
  it("leaves the name off a file that belongs to no document", () => {
    expect(issuedMenuItems(envelope())[2]?.label).toBe("Certificate · version 1");
  });
});

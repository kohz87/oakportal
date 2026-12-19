import { describe, expect, it } from "vitest";
import { tabDocumentNames } from "./tab-document-names";

describe("tabDocumentNames", () => {
  it("returns every name whole, however long, with no number", () => {
    const long = "ZZ UX TEST Conveyance of the annual general meeting minutes and the resolutions passed at it 2026.pdf";
    expect(tabDocumentNames(["Board minutes.pdf", long])).toEqual([
      { name: "Board minutes.pdf", suffix: "" },
      { name: long, suffix: "" },
    ]);
  });

  it("numbers equal names apart from the name, in order, and leaves different ones alone", () => {
    expect(tabDocumentNames(["ZZ UX TEST Lease.pdf", "ZZ UX TEST Lease.pdf", "ZZ UX TEST Minutes.pdf"])).toEqual([
      { name: "ZZ UX TEST Lease.pdf", suffix: " (1)" },
      { name: "ZZ UX TEST Lease.pdf", suffix: " (2)" },
      { name: "ZZ UX TEST Minutes.pdf", suffix: "" },
    ]);
  });
});

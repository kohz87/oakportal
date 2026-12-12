import { describe, expect, it } from "vitest";
import { tabDocumentNames } from "./tab-document-names";

describe("tabDocumentNames", () => {
  it("leaves short names unchanged", () => {
    expect(tabDocumentNames(["Board minutes.pdf", "Lease.pdf"])).toEqual(["Board minutes.pdf", "Lease.pdf"]);
  });

  it("keeps the part that differs in long names that share a start", () => {
    const labels = tabDocumentNames(["Kopi Lane Holdings board resolution 2025", "Kopi Lane Holdings board resolution 2026"]);
    expect(labels[0]).toContain("2025");
    expect(labels[1]).toContain("2026");
    expect(labels[0]).not.toBe(labels[1]);
    for (const label of labels) expect(label.length).toBeLessThanOrEqual(30);
  });

  it("tells apart long names that differ at the start", () => {
    const labels = tabDocumentNames(["Quarterly management accounts for Kopi Lane 2026.pdf", "Annual management accounts for Kopi Lane 2026.pdf"]);
    expect(labels[0]).not.toBe(labels[1]);
  });

  it("numbers two identical labels", () => {
    const name = "Kopi Lane Holdings board resolution on the lease renewal 2026.pdf";
    expect(tabDocumentNames([name, name])).toEqual([expect.stringMatching(/ \(1\)$/), expect.stringMatching(/ \(2\)$/)]);
  });
});

import { describe, expect, it } from "vitest";
import { envelopeReference } from "@/lib/labels/envelope-reference";
import { envelopeIdentityLine } from "./envelope-identity-line";
import { envelopeListBackHref } from "./envelope-list-back-href";
import { listNotes } from "./list-notes";
import { returnedRowId } from "./returned-row-id";

describe("envelope reference and identity line", () => {
  it("takes the last six characters of the envelope id, in upper case", () => {
    expect(envelopeReference("cmabc123xyz789")).toBe("XYZ789");
  });

  it("shows the reference, the count and the first two names with a count of the rest", () => {
    const followUp = { signers: [{ name: "A" }, { name: "B" }, { name: "C" }] };
    expect(envelopeIdentityLine({ id: "cmabc123xyz789", documentCount: 2, followUp })).toBe("Ref XYZ789 · 2 documents · A, B +1");
  });

  it("uses the singular for one document and leaves out the names when there is no follow-up", () => {
    expect(envelopeIdentityLine({ id: "cmabc123xyz789", documentCount: 1 })).toBe("Ref XYZ789 · 1 document");
  });
});

describe("list notes", () => {
  it("gives no note for the plain list", () => {
    expect(listNotes({ tab: "all", q: "" })).toEqual([]);
  });

  it("explains a search and the Needs attention tab", () => {
    const notes = listNotes({ tab: "attn", q: "x" });
    expect(notes).toHaveLength(2);
    expect(notes[0]).toBe("Tab counts are filtered: they show only envelopes matching “x”.");
    expect(notes[1]).toContain("Needs attention lists envelopes a signer declined.");
  });
});

describe("return address and row focus", () => {
  it("keeps a list address with its own query unchanged", () => {
    const href = "/documents/esigning?tab=done&q=a&sort=stageAt&dir=desc&page=2";
    expect(envelopeListBackHref(href)).toBe(href);
  });

  it("sends any other address to the plain list", () => {
    for (const raw of ["https://evil.example", "//evil", "/documents/esigning/../x", "/documents/esigningx?a=1", undefined]) {
      expect(envelopeListBackHref(raw)).toBe("/documents/esigning");
    }
  });

  it("reads the id from a row hash only", () => {
    expect(returnedRowId("#row-abc")).toBe("abc");
    expect(returnedRowId("#x")).toBeNull();
    expect(returnedRowId('#row-a"]')).toBeNull();
  });
});

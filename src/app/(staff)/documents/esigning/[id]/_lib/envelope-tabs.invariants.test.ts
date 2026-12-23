import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { DocumentRow } from "./document-rows";
import { envelopeTabs } from "./envelope-tabs";

const row = (key: string, more: Partial<DocumentRow> = {}): DocumentRow => ({ key, name: "ZZ " + key, detail: "", previewHref: "", downloadHref: "", documentId: key, ...more });
const status = fc.constantFrom("QUEUED", "NOTIFIED", "VIEWED", "SIGNED", "DECLINED") as fc.Arbitrary<never>;

describe("envelopeTabs", () => {
  it("counts the people who sign each document, and is green only when all of them have", () => {
    fc.assert(
      fc.property(fc.array(fc.record({ status, documentIds: fc.subarray(["a", "b"]), type: fc.constantFrom("SIGNER", "CC") as fc.Arbitrary<never> }), { maxLength: 5 }), (recipients) => {
        const tabs = envelopeTabs({ status: "SENT", documents: [{ id: "a", toRead: null }, { id: "b", toRead: null }, { id: "c", toRead: true }], recipients }, [row("a"), row("b"), row("c")]);
        for (const [at, id] of ["a", "b"].entries()) {
          const signers = recipients.filter((one: { type: string; documentIds: string[] }) => one.type === "SIGNER" && one.documentIds.includes(id));
          const signed = signers.filter((one: { status: string }) => one.status === "SIGNED").length;
          const done = signers.length > 0 && signed === signers.length;
          expect(tabs[at]).toMatchObject(done ? { state: "done", note: "Signed" } : signers.length === 0 ? { state: "none" } : { state: "none", note: signed + " of " + signers.length + " signed", count: signed + "/" + signers.length });
        }
        expect(tabs[2]).toMatchObject({ state: "none", note: "To read" });
      }),
    );
  });

  it("completed, every signed document and the certificate are green; what is to read stays grey", () => {
    const tabs = envelopeTabs({ status: "COMPLETED", documents: [{ id: "a", toRead: null }, { id: "c", toRead: true }], recipients: [] }, [row("a"), row("c"), row("file-x", { documentId: undefined, certificate: true })]);
    expect(tabs.map(({ name, state, note }) => [name, state, note])).toEqual([["ZZ a", "done", "Signed"], ["ZZ c", "none", "To read"], ["Certificate", "done", "Completed"]]);
  });
});

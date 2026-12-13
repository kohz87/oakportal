import { describe, expect, it } from "vitest";
import { completionFiles, type IssuedForMail } from "./completion-files";

const ref = (id: string, size = 10) => ({ artifactId: "a-" + id, storedFileId: "f-" + id, size });
const certificate = { ...ref("cert", 5), name: "Certificate OAK-1.pdf" };

function issued(docs: { id: string; name: string; combined: boolean }[]): IssuedForMail {
  return {
    certificate,
    documents: docs.map((doc) => ({
      documentId: doc.id,
      name: doc.name,
      signed: ref("signed-" + doc.id),
      combined: doc.combined ? ref("combined-" + doc.id, 20) : null,
    })),
  };
}

describe("completionFiles", () => {
  it("gives the combined file of each document and no separate certificate", () => {
    const input = issued([
      { id: "d1", name: "A (signed).pdf", combined: true },
      { id: "d2", name: "B (signed).pdf", combined: true },
    ]);
    const out = completionFiles(["d1", "d2"], input);
    expect(out.certificateInside).toBe(true);
    expect(out.files).toEqual([
      { ...ref("combined-d1", 20), name: "A (signed).pdf" },
      { ...ref("combined-d2", 20), name: "B (signed).pdf" },
    ]);
  });

  it("gives the plain signed copy for a document without a combined file, and the certificate once, last", () => {
    const input = issued([
      { id: "d1", name: "A (signed).pdf", combined: true },
      { id: "d2", name: "B (signed).pdf", combined: false },
    ]);
    const out = completionFiles(["d1", "d2"], input);
    expect(out.certificateInside).toBe(false);
    expect(out.files.map((file) => [file.name, file.storedFileId])).toEqual([
      ["A (signed).pdf", "f-combined-d1"],
      ["B (signed).pdf", "f-signed-d2"],
      ["Certificate OAK-1.pdf", "f-cert"],
    ]);
  });

  it("gives only the certificate when no document is wanted", () => {
    const out = completionFiles([], issued([{ id: "d1", name: "A (signed).pdf", combined: true }]));
    expect(out).toEqual({ files: [{ ...certificate }], certificateInside: false });
  });

  it("leaves out documents whose ids are not wanted", () => {
    const input = issued([
      { id: "d1", name: "A (signed).pdf", combined: true },
      { id: "d2", name: "Side letter (signed).pdf", combined: true },
    ]);
    const out = completionFiles(["d1"], input);
    expect(out.files.map((file) => file.name)).toEqual(["A (signed).pdf"]);
    expect(out.certificateInside).toBe(true);
  });

  it("gives a file the same number also to a person who does not get the first of that name", () => {
    const input = issued([
      { id: "d1", name: "Lease (signed).pdf", combined: true },
      { id: "d2", name: "lease (signed).pdf", combined: true },
    ]);
    expect(completionFiles(["d2"], input).files.map((file) => file.name)).toEqual(["lease (signed) (2).pdf"]);
  });

  it("numbers names that repeat as the envelope page does, ignoring case, and leaves different names alone", () => {
    const input = issued([
      { id: "d1", name: "A (signed).pdf", combined: true },
      { id: "d2", name: "a (SIGNED).PDF", combined: true },
      { id: "d3", name: "Notes", combined: true },
      { id: "d4", name: "Notes", combined: true },
      { id: "d5", name: "Other.pdf", combined: true },
    ]);
    const out = completionFiles(["d1", "d2", "d3", "d4", "d5"], input);
    expect(out.files.map((file) => file.name)).toEqual([
      "A (signed).pdf",
      "a (SIGNED) (2).PDF",
      "Notes",
      "Notes (2)",
      "Other.pdf",
    ]);
  });
});

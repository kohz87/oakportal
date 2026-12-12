import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "./envelope-types";
import { issuedFiles } from "./issued-files";

const at = new Date("2026-12-12T02:00:00Z");
const artifact = (patch: Record<string, unknown>) => ({ id: "a1", kind: "SIGNED_DOCUMENT", version: 1, byteSize: 2048, sha256: "x", createdAt: at, documentId: "d1", ...patch });
const envelopeWith = (artifacts: unknown[], patch: Record<string, unknown> = {}) =>
  ({
    id: "e1",
    documents: [
      { id: "d1", fileName: "Deed.pdf" },
      { id: "d2", fileName: "Deed.pdf" },
    ],
    artifacts,
    currentArtifactVersion: 1,
    pdfGenerationStatus: "COMPLETED",
    ...patch,
  }) as unknown as Pick<EnvelopeView, "id" | "artifacts" | "documents" | "currentArtifactVersion" | "pdfGenerationStatus">;

describe("issuedFiles", () => {
  it("names a signed copy by its kind and its document, and the certificate by its kind", () => {
    const files = issuedFiles(
      envelopeWith([artifact({ id: "a1" }), artifact({ id: "a2", kind: "CERTIFICATE", documentId: null })]),
    );
    expect(files.map((file) => file.label)).toEqual(["Signed: Deed.pdf", "Certificate of completion"]);
    expect(files[0]!.href).toBe("/documents/esigning/e1/artifacts/a1/file");
    expect(files[0]!.fullName).toBe("Signed: Deed.pdf");
    expect(files[0]!.title).toContain("2 KB");
  });

  it("keeps two long names that shorten to the same label apart", () => {
    const first = "A".repeat(21) + "-first-" + "Z".repeat(18);
    const second = "A".repeat(21) + "-second-" + "Z".repeat(18);
    const files = issuedFiles(
      envelopeWith(
        [artifact({ id: "a1", documentId: "d1" }), artifact({ id: "a2", documentId: "d2" })],
        { documents: [{ id: "d1", fileName: first }, { id: "d2", fileName: second }] },
      ),
    );
    expect(files).toHaveLength(2);
    expect(files[0]!.label).not.toBe(files[1]!.label);
    expect(files[0]!.fullName).toBe("Signed: " + first + " (1)");
    expect(files[1]!.fullName).toBe("Signed: " + second + " (2)");
  });

  it("numbers two documents with the same name in document order, in the spoken name too", () => {
    const files = issuedFiles(envelopeWith([artifact({ id: "second", documentId: "d2" }), artifact({ id: "first", documentId: "d1" })]));
    const named = Object.fromEntries(files.map((file) => [file.id, [file.label, file.fullName]]));
    expect(named).toEqual({
      first: ["Signed: Deed.pdf (1)", "Signed: Deed.pdf (1)"],
      second: ["Signed: Deed.pdf (2)", "Signed: Deed.pdf (2)"],
    });
  });

  it("hides the earlier versions of a re-made copy once the current version is known", () => {
    const files = issuedFiles(
      envelopeWith([artifact({ id: "old", version: 1 }), artifact({ id: "new", version: 2 })], { currentArtifactVersion: 2 }),
    );
    expect(files.map((file) => file.id)).toEqual(["new"]);
  });

  it("keeps every version, named, when the current version is not known", () => {
    const files = issuedFiles(
      envelopeWith([artifact({ id: "v1", version: 1 }), artifact({ id: "v2", version: 2 })], { currentArtifactVersion: null }),
    );
    expect(files.map((file) => file.label)).toEqual(["Signed: Deed.pdf · version 1", "Signed: Deed.pdf · version 2"]);
  });

  it("lists nothing while the files are being made or after a failed run", () => {
    for (const status of ["PENDING", "PROCESSING", "FAILED"]) {
      expect(issuedFiles(envelopeWith([artifact({})], { pdfGenerationStatus: status }))).toEqual([]);
    }
  });

  it("does not list the copy with the certificate beside its plain signed copy", () => {
    const files = issuedFiles(envelopeWith([artifact({ id: "a1" }), artifact({ id: "a2", kind: "DOCUMENT_WITH_CERTIFICATE" })]));
    expect(files.map((file) => file.id)).toEqual(["a1"]);
  });

  it("lists the copy with the certificate when it is all a document has, in its current version only", () => {
    const only = issuedFiles(
      envelopeWith(
        [artifact({ id: "old", kind: "DOCUMENT_WITH_CERTIFICATE", version: 1 }), artifact({ id: "new", kind: "DOCUMENT_WITH_CERTIFICATE", version: 2 })],
        { currentArtifactVersion: 2 },
      ),
    );
    expect(only.map((file) => file.id)).toEqual(["new"]);
  });

  it("names a package for what it is", () => {
    const files = issuedFiles(envelopeWith([artifact({ id: "p1", kind: "PACKAGE_DOCUMENTS", documentId: null })]));
    expect(files[0]!.label).toBe("All signed documents in one PDF");
  });
});

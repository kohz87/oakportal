import { describe, expect, it } from "vitest";
import { completedFiles, type CompletedFileInput } from "./completed-files";

const DOC_A = { id: "docA", fileName: "Lease.pdf" };
const DOC_B = { id: "docB", fileName: "Deed.pdf" };

function artifact(id: string, kind: string, documentId: string | null, version: number, fileName: string | null = null) {
  return { id, kind, documentId, version, byteSize: 100, fileName };
}

function input(overrides: Partial<CompletedFileInput>): CompletedFileInput {
  return {
    documents: [DOC_A, DOC_B],
    certificateId: "CERT-0001",
    artifacts: [],
    currentArtifactVersion: null,
    pdfGenerationStatus: "COMPLETED",
    ...overrides,
  };
}

describe("completedFiles", () => {
  it("lists the combined file for each document once and hides the certificate when every document has one", () => {
    const out = completedFiles(
      input({
        artifacts: [
          artifact("sa", "SIGNED_DOCUMENT", "docA", 1),
          artifact("ca", "DOCUMENT_WITH_CERTIFICATE", "docA", 1),
          artifact("sb", "SIGNED_DOCUMENT", "docB", 1),
          artifact("cb", "DOCUMENT_WITH_CERTIFICATE", "docB", 1),
          artifact("cert", "CERTIFICATE", null, 1),
        ],
        currentArtifactVersion: 1,
      }),
    );
    expect(out.documents.map((f) => f.artifactId)).toEqual(["ca", "cb"]);
    expect(out.certificate?.artifactId).toBe("cert");
    expect(out.showCertificate).toBe(false);
  });

  it("shows the certificate when one document lacks the combined file", () => {
    const out = completedFiles(
      input({
        artifacts: [
          artifact("ca", "DOCUMENT_WITH_CERTIFICATE", "docA", 1),
          artifact("sb", "SIGNED_DOCUMENT", "docB", 1),
          artifact("cert", "CERTIFICATE", null, 1),
        ],
        currentArtifactVersion: 1,
      }),
    );
    expect(out.documents.map((f) => f.kind)).toEqual(["DOCUMENT_WITH_CERTIFICATE", "SIGNED_DOCUMENT"]);
    expect(out.showCertificate).toBe(true);
  });

  it("ignores a stale combined file of version 1 when the envelope is on version 2", () => {
    const out = completedFiles(
      input({
        documents: [DOC_A],
        artifacts: [
          artifact("ca1", "DOCUMENT_WITH_CERTIFICATE", "docA", 1),
          artifact("sa2", "SIGNED_DOCUMENT", "docA", 2),
          artifact("cert2", "CERTIFICATE", null, 2),
        ],
        currentArtifactVersion: 2,
      }),
    );
    expect(out.documents.map((f) => f.artifactId)).toEqual(["sa2"]);
  });

  it("lists nothing while the files are being made or have failed", () => {
    const artifacts = [artifact("sa", "SIGNED_DOCUMENT", "docA", 1), artifact("cert", "CERTIFICATE", null, 1)];
    for (const pdfGenerationStatus of ["PENDING", "PROCESSING", "FAILED"]) {
      const out = completedFiles(input({ artifacts, currentArtifactVersion: 1, pdfGenerationStatus }));
      expect(out).toEqual({ documents: [], certificate: null, showCertificate: false, others: [] });
    }
  });

  it("takes the highest version when the envelope has no current version", () => {
    const out = completedFiles(
      input({
        documents: [DOC_A],
        artifacts: [artifact("old", "SIGNED_DOCUMENT", "docA", 1), artifact("new", "SIGNED_DOCUMENT", "docA", 2)],
        currentArtifactVersion: null,
      }),
    );
    expect(out.documents.map((f) => f.artifactId)).toEqual(["new"]);
  });

  it("numbers two documents with the same name", () => {
    const out = completedFiles(
      input({
        documents: [
          { id: "docA", fileName: "Deed.pdf" },
          { id: "docB", fileName: "Deed.pdf" },
        ],
        artifacts: [artifact("a", "SIGNED_DOCUMENT", "docA", 1, "Deed (signed).pdf"), artifact("b", "SIGNED_DOCUMENT", "docB", 1, "Deed (signed).pdf")],
        currentArtifactVersion: 1,
      }),
    );
    expect(out.documents.map((f) => f.name)).toEqual(["Deed (signed).pdf", "Deed (signed) (2).pdf"]);
  });

  it("lists imported packages only when no document has a file", () => {
    const packages = [artifact("pkg", "PACKAGE_DOCUMENTS", null, 1, "Imported bundle.pdf")];
    const none = completedFiles(input({ documents: [], artifacts: packages, currentArtifactVersion: null }));
    expect(none.others.map((f) => f.name)).toEqual(["Imported bundle.pdf"]);
    const withFile = completedFiles(input({ artifacts: [...packages, artifact("sa", "SIGNED_DOCUMENT", "docA", 1)], currentArtifactVersion: null }));
    expect(withFile.others).toEqual([]);
  });

  it("uses fallback names when the stored file name is missing", () => {
    const out = completedFiles(
      input({
        documents: [DOC_A],
        artifacts: [artifact("sa", "SIGNED_DOCUMENT", "docA", 1, null), artifact("cert", "CERTIFICATE", null, 1, null)],
        currentArtifactVersion: 1,
      }),
    );
    expect(out.documents[0]?.name).toBe("Lease (signed).pdf");
    expect(out.certificate?.name).toBe("Certificate CERT-0001.pdf");
  });
});

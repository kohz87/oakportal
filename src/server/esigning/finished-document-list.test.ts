import { describe, expect, it } from "vitest";
import { completedFiles, type CompletedFileInput } from "./completed-files";
import { finishedDocumentList } from "./finished-document-list";

const originals = [
  { id: "d1", name: "Resolution.pdf", blocked: "Needs access to the vault" },
  { id: "d2", name: "Consent.pdf", blocked: null },
];
type Artifact = CompletedFileInput["artifacts"][number];
const artifact = (id: string, kind: string, documentId: string | null, fileName: string): Artifact => ({ id, kind, documentId, version: 1, byteSize: 10, fileName });
const list = (artifacts: Artifact[], pdfGenerationStatus: string | null = "COMPLETED") =>
  finishedDocumentList(
    originals,
    completedFiles({
      documents: originals.map((item) => ({ id: item.id, fileName: item.name })),
      certificateId: "CERT-1",
      artifacts,
      currentArtifactVersion: 1,
      pdfGenerationStatus,
    }),
  );

describe("finishedDocumentList", () => {
  it("lists the signed files and the certificate, openable without the originals' access", () => {
    expect(
      list([
        artifact("a1", "SIGNED_DOCUMENT", "d1", "Resolution (signed).pdf"),
        artifact("a2", "SIGNED_DOCUMENT", "d2", "Consent (signed).pdf"),
        artifact("a3", "CERTIFICATE", null, "Certificate.pdf"),
      ]),
    ).toEqual([
      { id: "d1", name: "Resolution (signed).pdf", blocked: null, artifactId: "a1" },
      { id: "d2", name: "Consent (signed).pdf", blocked: null, artifactId: "a2" },
      { id: "a3", name: "Certificate.pdf", blocked: null, artifactId: "a3" },
    ]);
  });

  it("does not list the certificate again when every file already ends with it", () => {
    const listed = list([
      artifact("a1", "DOCUMENT_WITH_CERTIFICATE", "d1", "Resolution (signed).pdf"),
      artifact("a2", "DOCUMENT_WITH_CERTIFICATE", "d2", "Consent (signed).pdf"),
      artifact("a3", "CERTIFICATE", null, "Certificate.pdf"),
    ]);
    expect(listed.map((item) => item.artifactId)).toEqual(["a1", "a2"]);
  });

  it("keeps the original of a document that has no finished file", () => {
    const listed = list([artifact("a2", "SIGNED_DOCUMENT", "d2", "Consent (signed).pdf")]);
    expect(listed[0]).toBe(originals[0]);
    expect(listed[1]!.artifactId).toBe("a2");
  });

  it("lists a package in place of the originals", () => {
    expect(list([artifact("p1", "PACKAGE_DOCUMENTS", null, "Signed documents.pdf")]).map((item) => item.id)).toEqual(["p1"]);
  });

  it.each(["PENDING", "PROCESSING", "FAILED"])("lists the originals while the finished files are %s", (status) => {
    expect(list([artifact("a1", "SIGNED_DOCUMENT", "d1", "Resolution (signed).pdf")], status)).toEqual(originals);
  });
});

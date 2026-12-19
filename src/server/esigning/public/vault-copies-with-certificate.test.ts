import { describe, expect, it } from "vitest";
import type { IssuedForMail } from "./completion-files";
import type { VaultCopyInput } from "./file-vault-copies";
import { vaultCopiesWithCertificate } from "./vault-copies-with-certificate";

// Made-up ids and names only.
const signed: VaultCopyInput[] = [
  { documentId: "zz-doc-1", name: "ZZ UX TEST Board pack (signed).pdf", storedFileId: "zz-plain-1", originalFileName: "ZZ UX TEST Board pack.pdf" },
  { documentId: "zz-doc-2", name: "ZZ UX TEST Letter (signed).pdf", storedFileId: "zz-plain-2", originalFileName: "ZZ UX TEST Letter.pdf" },
];

const ref = (id: string) => ({ artifactId: "art-" + id, storedFileId: id, size: 10 });
const issued = (combinedFor: Record<string, boolean>): IssuedForMail["documents"] =>
  Object.keys(combinedFor).map((documentId) => ({
    documentId,
    name: "ZZ UX TEST " + documentId,
    signed: ref("zz-plain-" + documentId.slice(-1)),
    combined: combinedFor[documentId] ? ref("zz-combined-" + documentId.slice(-1)) : null,
  }));

describe("vaultCopiesWithCertificate", () => {
  it("replaces every stored file with its combined file and keeps the names", () => {
    const result = vaultCopiesWithCertificate(signed, issued({ "zz-doc-1": true, "zz-doc-2": true }));
    expect(result.copies.map((copy) => copy.storedFileId)).toEqual(["zz-combined-1", "zz-combined-2"]);
    expect(result.copies.map((copy) => copy.name)).toEqual(signed.map((copy) => copy.name));
    expect(result.copies.map((copy) => copy.originalFileName)).toEqual(signed.map((copy) => copy.originalFileName));
    expect(result.withoutCertificate).toEqual([]);
  });

  it("keeps the plain copy and lists it when its combined file is missing", () => {
    const result = vaultCopiesWithCertificate(signed, issued({ "zz-doc-1": false, "zz-doc-2": true }));
    expect(result.copies.map((copy) => copy.storedFileId)).toEqual(["zz-plain-1", "zz-combined-2"]);
    expect(result.withoutCertificate).toEqual(["zz-doc-1"]);
  });

  it("keeps every plain copy and lists them all when nothing was issued with a certificate", () => {
    const result = vaultCopiesWithCertificate(signed, []);
    expect(result.copies.map((copy) => copy.storedFileId)).toEqual(["zz-plain-1", "zz-plain-2"]);
    expect(result.withoutCertificate).toEqual(["zz-doc-1", "zz-doc-2"]);
  });

  it("does not change its inputs", () => {
    const inputs = structuredClone(signed);
    const issuedDocs = issued({ "zz-doc-1": true, "zz-doc-2": false });
    const issuedCopy = structuredClone(issuedDocs);
    vaultCopiesWithCertificate(signed, issuedDocs);
    expect(signed).toEqual(inputs);
    expect(issuedDocs).toEqual(issuedCopy);
  });
});

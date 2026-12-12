import { createHash } from "node:crypto";
import { PDFDocument } from "pdf-lib";
import type { Ctx } from "@/lib/ctx/types";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { readStoredFile } from "@/lib/storage/read-file";
import { appendCertificatePages } from "./append-certificate-pages";
import type { IssuedForMail } from "./completion-files";
import { storeIssuedArtifact } from "./store-issued-artifact";

const FAILED_TEXT = "Could not make the signed files with the certificate";

// Makes each document's combined file (signed copy with the certificate pages at the end) and stores it. Never throws: a document
// whose combined file fails keeps combined null (its mail then carries the plain signed copy). One document at a time, so only one
// large file is in memory at once. Returns copies; the input is not changed.
export async function makeDocumentsWithCertificate(
  ctx: Ctx,
  input: { envelopeId: string; version: number; documents: IssuedForMail["documents"]; certificateBytes: Uint8Array },
): Promise<IssuedForMail["documents"]> {
  if (input.documents.length === 0) return input.documents.map((doc) => ({ ...doc }));
  let certificate: PDFDocument;
  try {
    certificate = await PDFDocument.load(input.certificateBytes);
  } catch (err) {
    logUnexpectedError(FAILED_TEXT, err);
    return input.documents.map((doc) => ({ ...doc }));
  }
  const certificateDigest = createHash("sha256").update(input.certificateBytes).digest("hex");
  const out: IssuedForMail["documents"] = [];
  for (const doc of input.documents) {
    let combined: IssuedForMail["documents"][number]["combined"] = null;
    try {
      const stored = await readStoredFile(ctx, doc.signed.storedFileId);
      const bytes = await appendCertificatePages(stored.bytes, certificate);
      const issued = await storeIssuedArtifact(ctx, {
        envelopeId: input.envelopeId,
        documentId: doc.documentId,
        kind: "DOCUMENT_WITH_CERTIFICATE",
        version: input.version,
        name: doc.name,
        bytes,
        sourceDigests: {
          signed: createHash("sha256").update(stored.bytes).digest("hex"),
          certificate: certificateDigest,
        },
      });
      combined = { artifactId: issued.artifact.id, storedFileId: issued.storedFileId, size: bytes.byteLength };
    } catch (err) {
      logUnexpectedError(FAILED_TEXT, err);
    }
    out.push({ ...doc, combined });
  }
  return out;
}

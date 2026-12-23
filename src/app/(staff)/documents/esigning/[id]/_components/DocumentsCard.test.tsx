import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { EnvelopeView } from "../_lib/envelope-types";
import { DocumentsCard } from "./DocumentsCard";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => undefined }), usePathname: () => "/" }));
vi.mock("../actions/retry-completion-action", () => ({ retryCompletionAction: vi.fn() }));

const DOC = { id: "d1", fileName: "Lease.pdf", pageCount: 3, fileSize: 2048, sortOrder: 0 };
const DOC2 = { id: "d2", fileName: "Deed.pdf", pageCount: 1, fileSize: 0, sortOrder: 1 };

// Fixtures are plain values; a test spreads them to change what it needs.
const SENT_ENVELOPE = {
  id: "e1",
  status: "SENT",
  certificateId: "CERT-1",
  documents: [DOC],
  recipients: [],
  artifacts: [],
  currentArtifactVersion: null,
  pdfGenerationStatus: null,
  pdfGenerationAttempts: 0,
  pdfGenerationClaimedAt: null,
  pdfGenerationError: null,
  completedAt: null,
} as unknown as EnvelopeView;

const COMPLETED_ENVELOPE = {
  ...SENT_ENVELOPE,
  status: "COMPLETED",
  completedAt: new Date(),
  pdfGenerationStatus: "COMPLETED",
  currentArtifactVersion: 1,
} as unknown as EnvelopeView;

const SIGNED_ARTIFACT = {
  id: "a1",
  kind: "SIGNED_DOCUMENT",
  documentId: "d1",
  version: 1,
  byteSize: 4096,
  sha256: "x",
  createdAt: new Date(),
  fileName: "Lease (signed).pdf" as string | null,
};
const certificateArtifact = { id: "c1", kind: "CERTIFICATE", documentId: null, version: 1, byteSize: 1024, sha256: "y", createdAt: new Date(), fileName: "Certificate CERT-1.pdf" };
const combinedArtifact = { ...SIGNED_ARTIFACT, id: "a2", kind: "DOCUMENT_WITH_CERTIFICATE" };

describe("DocumentsCard", () => {
  it("has the original with pages and size while the envelope is out", () => {
    const html = renderToStaticMarkup(<DocumentsCard envelope={SENT_ENVELOPE} canRetry={false} />);
    expect(html).toContain("Lease.pdf");
    expect(html).toContain("3 pages");
    expect(html).toContain("2 KB");
    expect(html).not.toContain("Download all");
  });

  it("has the combined file for each document, and the certificate last, chosen and green, once completed", () => {
    const html = renderToStaticMarkup(
      <DocumentsCard envelope={{ ...COMPLETED_ENVELOPE, artifacts: [combinedArtifact, certificateArtifact] } as unknown as EnvelopeView} canRetry={false} />,
    );
    expect(html).toContain("Files ready");
    expect([...html.matchAll(/role="tab" [^>]*aria-label="([^"]*)"/g)].map((tab) => tab[1])).toEqual(["Lease (signed).pdf, Signed", "Certificate, Completed"]);
    expect(html).toMatch(/class="doc-tab on is-done" aria-selected="true"[^>]*aria-label="Certificate, Completed"/);
    // One document at a time, with its own Download.
    expect(html).toContain('aria-label="Download Certificate CERT-1.pdf"');
    expect(html).not.toContain('aria-label="Download Lease');
    expect(html).toContain("Download all");
  });

  it("lists the signed copy and the certificate when a document has no combined file", () => {
    const html = renderToStaticMarkup(<DocumentsCard envelope={{ ...COMPLETED_ENVELOPE, artifacts: [SIGNED_ARTIFACT, certificateArtifact] } as unknown as EnvelopeView} canRetry={false} />);
    expect(html).toContain("Lease (signed).pdf");
    expect(html).toContain("Certificate CERT-1.pdf");
  });

  it("shows the stored names, and numbers two documents with the same name", () => {
    const html = renderToStaticMarkup(
      <DocumentsCard
        envelope={{
          ...COMPLETED_ENVELOPE,
          documents: [DOC, { ...DOC2, fileName: "Lease.pdf" }],
          artifacts: [SIGNED_ARTIFACT, { ...SIGNED_ARTIFACT, id: "a3", documentId: "d2" }],
        } as unknown as EnvelopeView}
        canRetry={false}
      />,
    );
    expect(html).toContain("Lease (signed).pdf");
    expect(html).toContain("Lease (signed) (2).pdf");
  });

  it("offers Try again only when the person may retry a failed run, and never links to a file after one", () => {
    const failed = {
      ...COMPLETED_ENVELOPE,
      pdfGenerationStatus: "FAILED",
      pdfGenerationError: "boom",
      pdfGenerationAttempts: 1,
      artifacts: [SIGNED_ARTIFACT],
    } as unknown as EnvelopeView;
    expect(renderToStaticMarkup(<DocumentsCard envelope={failed} canRetry />)).toContain("Try again");
    const html = renderToStaticMarkup(<DocumentsCard envelope={failed} canRetry={false} />);
    expect(html).not.toContain("Try again");
    expect(html).toContain("The files could not be made");
    expect(html).not.toContain("/artifacts/");
  });

  it("says the files are being made while they are", () => {
    const html = renderToStaticMarkup(<DocumentsCard envelope={{ ...COMPLETED_ENVELOPE, pdfGenerationStatus: "PROCESSING", pdfGenerationClaimedAt: new Date() } as unknown as EnvelopeView} canRetry={false} />);
    expect(html).toContain("All signatures received, the files are being made");
  });

  it("gives the original of a document with no file a plain Download link", () => {
    const html = renderToStaticMarkup(<DocumentsCard envelope={{ ...SENT_ENVELOPE, documents: [DOC2] } as unknown as EnvelopeView} canRetry={false} />);
    expect(html).toContain("/documents/esigning/e1/documents/d2/file?download=1");
  });
});

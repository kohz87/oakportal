import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../_components/FilingRowButtons", () => ({
  FilingRowButtons: (props: { canClose: boolean }) => <span>{props.canClose ? "buttons-with-close" : "buttons-retry-only"}</span>,
}));

import type { EnvelopeFilingRow } from "@/server/sharepoint/filing/list-envelope-filings";
import { FilingFilesCard } from "./FilingFilesCard";

const row = (patch: Partial<EnvelopeFilingRow>): EnvelopeFilingRow => ({
  id: "f1",
  documentId: "d1",
  title: "Deed.pdf",
  status: "COMPLETED",
  destinationKind: "INTENDED",
  relativePath: "Signed documents/2026",
  closedByHand: false,
  folderName: "Acme Pte Ltd",
  filedAt: new Date("2026-12-12T02:00:00Z"),
  webUrl: "https://sharepoint.example.test/sites/acme/Deed.pdf",
  lastError: null,
  canRetry: false,
  canClose: false,
  ...patch,
});
const documents = [
  { id: "d1", fileName: "Deed.pdf" },
  { id: "d2", fileName: "Lease.pdf" },
];

describe("FilingFilesCard", () => {
  it("counts the copies in each folder, with the folder named for each", () => {
    const filings = [
      row({ id: "a", documentId: "d1", relativePath: "Signed documents/2025" }),
      row({ id: "b", documentId: "d2", relativePath: "Signed documents/2026" }),
    ];
    const html = renderToStaticMarkup(<FilingFilesCard filings={filings} documents={documents} companyName="Acme Pte Ltd" canUpdate={false} />);
    expect(html).toContain("1 in Clients › Acme Pte Ltd › Signed documents › 2025 · 1 in Clients › Acme Pte Ltd › Signed documents › 2026");
  });

  it("says a copy that is not filed is only meant for its folder", () => {
    const filings = [
      row({ id: "a", documentId: "d1" }),
      row({ id: "b", documentId: "d2", status: "REVIEW_REQUIRED", closedByHand: true, destinationKind: "ORPHAN", relativePath: "Ad hoc signing/2026", filedAt: null, webUrl: null }),
    ];
    const html = renderToStaticMarkup(<FilingFilesCard filings={filings} documents={documents} companyName="Acme Pte Ltd" canUpdate={false} />);
    expect(html).toContain("1 in Clients › Acme Pte Ltd › Signed documents › 2026 · 1 for Ad hoc signing › 2026");
    expect(html).not.toContain("1 in Ad hoc signing");
  });

  it("shows when a filed copy went, and a link to it when SharePoint gave one", () => {
    const html = renderToStaticMarkup(<FilingFilesCard filings={[row({})]} documents={documents} companyName="Acme Pte Ltd" canUpdate={false} />);
    expect(html).toContain("Filed ");
    expect(html).toContain('href="https://sharepoint.example.test/sites/acme/Deed.pdf"');
    expect(html).toContain("Open in SharePoint");
  });

  it("gives no link when SharePoint gave none", () => {
    const html = renderToStaticMarkup(<FilingFilesCard filings={[row({ webUrl: null })]} documents={documents} companyName="Acme Pte Ltd" canUpdate={false} />);
    expect(html).not.toContain("Open in SharePoint");
  });

  it("offers Retry only when the row can be retried, and to nobody without edit rights", () => {
    const stuck = row({ status: "FAILED_RETRYABLE", filedAt: null, webUrl: null, lastError: "SharePoint is busy", canRetry: true, canClose: false });
    expect(renderToStaticMarkup(<FilingFilesCard filings={[stuck]} documents={documents} companyName="Acme Pte Ltd" canUpdate />)).toContain("buttons-retry-only");
    expect(renderToStaticMarkup(<FilingFilesCard filings={[stuck]} documents={documents} companyName="Acme Pte Ltd" canUpdate={false} />)).not.toContain("buttons-");
    expect(renderToStaticMarkup(<FilingFilesCard filings={[row({})]} documents={documents} companyName="Acme Pte Ltd" canUpdate />)).not.toContain("buttons-");
  });

  it("offers Mark as done too for a row that can be closed", () => {
    const needsPerson = row({ status: "REVIEW_REQUIRED", filedAt: null, webUrl: null, canRetry: true, canClose: true });
    expect(renderToStaticMarkup(<FilingFilesCard filings={[needsPerson]} documents={documents} companyName="Acme Pte Ltd" canUpdate />)).toContain("buttons-with-close");
  });

  it("says a document with no filing is not filed in SharePoint", () => {
    const html = renderToStaticMarkup(<FilingFilesCard filings={[row({})]} documents={documents} companyName="Acme Pte Ltd" canUpdate={false} />);
    expect(html).toContain("Lease.pdf");
    expect(html).toContain("Not filed in SharePoint");
  });
});

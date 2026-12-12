import { describe, expect, it } from "vitest";
import type { EnvelopeFilingRow } from "@/server/sharepoint/filing/list-envelope-filings";
import { filingFolderOfRow } from "./filing-folder-of-row";

const row = (patch: Partial<EnvelopeFilingRow>): EnvelopeFilingRow => ({
  id: "f1",
  documentId: "d1",
  title: "Deed.pdf",
  status: "COMPLETED",
  destinationKind: "INTENDED",
  relativePath: null,
  closedByHand: false,
  folderName: null,
  filedAt: null,
  webUrl: null,
  lastError: null,
  canRetry: false,
  canClose: false,
  ...patch,
});

describe("filingFolderOfRow", () => {
  it("names the company folder and the year", () => {
    expect(filingFolderOfRow(row({ folderName: "Acme Pte Ltd", relativePath: "Signed documents/2026" }), "Acme Pte Ltd")).toBe(
      "Clients › Acme Pte Ltd › Signed documents › 2026",
    );
  });

  it("uses the company name when the linked folder name is not known", () => {
    expect(filingFolderOfRow(row({ relativePath: "Signed documents/2025" }), "Acme Pte Ltd")).toBe("Clients › Acme Pte Ltd › Signed documents › 2025");
  });

  it("names an ad hoc filing", () => {
    expect(filingFolderOfRow(row({ destinationKind: "ORPHAN", relativePath: "Ad hoc signing/2026" }), null)).toBe("Ad hoc signing › 2026");
  });

  it("leaves out a tail that is not a year", () => {
    expect(filingFolderOfRow(row({ folderName: "Acme Pte Ltd", relativePath: "Signed documents/Archive" }), null)).toBe(
      "Clients › Acme Pte Ltd › Signed documents",
    );
  });
});

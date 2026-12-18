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
  folderWebUrl: null,
  filedAt: null,
  webUrl: null,
  lastError: null,
  canRetry: false,
  canClose: false,
  ...patch,
});

describe("filingFolderOfRow", () => {
  const at = (path: string) => "https://firm.sharepoint.example/sites/zz/Shared%20Documents/" + path;

  it("names the company folder and the year", () => {
    expect(filingFolderOfRow(row({ folderName: "Acme Pte Ltd", folderWebUrl: at("Clients/Acme%20Pte%20Ltd"), relativePath: "Signed documents/2026" }), "Acme Pte Ltd")).toBe(
      "Clients › Acme Pte Ltd › Signed documents › 2026",
    );
  });

  it("keeps the folders between the clients folder and a nested linked folder", () => {
    expect(filingFolderOfRow(row({ folderName: "ZZ UX TEST Co", folderWebUrl: at("Clients/ZZ%20Group/ZZ%20UX%20TEST%20Co"), relativePath: "Signed documents/2026" }), null)).toBe(
      "Clients › ZZ Group › ZZ UX TEST Co › Signed documents › 2026",
    );
  });

  it("uses the company name alone when the linked folder is not known, and the folder's name alone outside the clients folder", () => {
    expect(filingFolderOfRow(row({ relativePath: "Signed documents/2025" }), "Acme Pte Ltd")).toBe("Acme Pte Ltd › Signed documents › 2025");
    expect(filingFolderOfRow(row({ folderName: "ZZ Old", folderWebUrl: at("ZZ%20Area/ZZ%20Old") }), null)).toBe("ZZ Old › Signed documents");
  });

  it("uses the clients folder named in the connector setting", () => {
    const nested = row({ folderName: "Acme Pte Ltd", folderWebUrl: at("Operations/0.%20ZZ%20Client%20Files/Acme%20Pte%20Ltd") });
    expect(filingFolderOfRow(nested, null, "Operations/0. ZZ Client Files")).toBe("Operations › 0. ZZ Client Files › Acme Pte Ltd › Signed documents");
  });

  it("names an ad hoc filing", () => {
    expect(filingFolderOfRow(row({ destinationKind: "ORPHAN", relativePath: "Ad hoc signing/2026" }), null)).toBe("Ad hoc signing › 2026");
  });

  it("leaves out a tail that is not a year", () => {
    expect(filingFolderOfRow(row({ folderName: "Acme Pte Ltd", folderWebUrl: at("Clients/Acme%20Pte%20Ltd"), relativePath: "Signed documents/Archive" }), null)).toBe(
      "Clients › Acme Pte Ltd › Signed documents",
    );
  });
});

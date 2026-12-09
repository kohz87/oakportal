import { describe, expect, it } from "vitest";
import type { EnvelopeFilingRow } from "@/server/sharepoint/filing/list-envelope-filings";
import { saveToText } from "./save-to-text";

const row = (status: "PENDING" | "COMPLETED" | "REVIEW_REQUIRED", destinationKind: "INTENDED" | "ORPHAN" = "ORPHAN", patch: Partial<EnvelopeFilingRow> = {}): EnvelopeFilingRow => ({
  status, destinationKind, relativePath: (destinationKind === "INTENDED" ? "Signed documents" : "Ad hoc signing") + "/2026", closedByHand: false, folderName: null, ...patch,
});

describe("saveToText", () => {
  it("says what will happen before the envelope is completed", () => {
    expect(saveToText({ completed: false, rows: [], companyName: null, sharePointOn: true })).toBe("Vault, and SharePoint once everyone has signed");
    expect(saveToText({ completed: false, rows: [], companyName: null, sharePointOn: false })).toBe("Vault only (SharePoint is switched off)");
  });

  it("says plainly that a completed envelope was not filed when there are no filings", () => {
    expect(saveToText({ completed: true, rows: [], companyName: "ZZ Test Pte. Ltd.", sharePointOn: true })).toBe("Vault only (not filed in SharePoint)");
  });

  it("shows the real state and folder from the filings", () => {
    expect(saveToText({ completed: true, rows: [row("COMPLETED", "INTENDED")], companyName: "ZZ Test Pte. Ltd.", sharePointOn: true })).toBe(
      "Vault, and SharePoint: 1 filed (Clients › ZZ Test Pte. Ltd. › Signed documents › 2026)",
    );
    expect(saveToText({ completed: true, rows: [row("COMPLETED"), row("PENDING"), row("REVIEW_REQUIRED")], companyName: null, sharePointOn: true })).toBe(
      "Vault, and SharePoint: 1 filed, 1 waiting, 1 need a person (Ad hoc signing › 2026)",
    );
  });

  it("does not call a filing closed by hand filed", () => {
    expect(saveToText({ completed: true, rows: [row("REVIEW_REQUIRED", "ORPHAN", { closedByHand: true }), row("COMPLETED")], companyName: null, sharePointOn: true })).toBe(
      "Vault, and SharePoint: 1 filed, 1 closed by hand (Ad hoc signing › 2026)",
    );
  });

  it("names the linked folder, not the company, and leaves out a year that is not a year", () => {
    const linked = row("COMPLETED", "INTENDED", { folderName: "ZZ Test (old name)", relativePath: "Signed documents/Filed 2019 batch" });
    expect(saveToText({ completed: true, rows: [linked], companyName: "ZZ Test Pte. Ltd.", sharePointOn: true })).toBe("Vault, and SharePoint: 1 filed (Clients › ZZ Test (old name) › Signed documents)");
  });
});

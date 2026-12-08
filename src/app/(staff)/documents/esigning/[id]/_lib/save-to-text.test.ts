import { describe, expect, it } from "vitest";
import { saveToText } from "./save-to-text";

const row = (status: "PENDING" | "COMPLETED" | "REVIEW_REQUIRED", destinationKind: "INTENDED" | "ORPHAN" = "ORPHAN") => ({ status, destinationKind, relativePath: (destinationKind === "INTENDED" ? "Signed documents" : "Ad hoc signing") + "/2026" });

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
});

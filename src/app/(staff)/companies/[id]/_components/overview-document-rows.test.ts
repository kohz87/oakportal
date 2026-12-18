import { describe, expect, it } from "vitest";
import type { OverviewData } from "./load-overview-data";
import { overviewDocumentRows } from "./overview-document-rows";

const day = (n: number) => new Date(Date.UTC(2026, 0, n));

describe("overviewDocumentRows", () => {
  it("merges both sources newest first and drops the oldest beyond the limit", () => {
    const data = {
      generated: [
        { id: "g1", title: "ZZ UX TEST Letter 1", status: "FINALIZED", templateName: "Letter", updatedAt: day(2) },
        { id: "g2", title: "ZZ UX TEST Letter 2", status: "DRAFT", templateName: null, updatedAt: day(5) },
        { id: "g3", title: "ZZ UX TEST Letter 3", status: "DRAFT", templateName: null, updatedAt: day(7) },
      ],
      vault: [
        { id: "v1", fileName: "ZZ UX TEST 1.pdf", category: "ACCOUNTS_PAYABLE", pipelineStatus: "EXTRACTION_DONE", financialStatus: null, createdAt: day(1) },
        { id: "v2", fileName: "ZZ UX TEST 2.pdf", category: null, pipelineStatus: "QUEUED", financialStatus: null, createdAt: day(3) },
        { id: "v3", fileName: "ZZ UX TEST 3.pdf", category: null, pipelineStatus: "QUEUED", financialStatus: null, createdAt: day(4) },
        { id: "v4", fileName: "ZZ UX TEST 4.pdf", category: null, pipelineStatus: "QUEUED", financialStatus: null, createdAt: day(6) },
      ],
    } as unknown as Pick<OverviewData, "generated" | "vault">;
    const rows = overviewDocumentRows(data, 6);
    expect(rows.map((r) => r.id)).toEqual(["generated-g3", "vault-v4", "generated-g2", "vault-v3", "vault-v2", "generated-g1"]);
  });

  it("links each kind to its own page", () => {
    const data = {
      generated: [{ id: "g1", title: "A", status: "DRAFT", templateName: "Letter", updatedAt: day(1) }],
      vault: [{ id: "v1", fileName: "B.pdf", category: null, pipelineStatus: "QUEUED", financialStatus: null, createdAt: day(2) }],
    } as unknown as Pick<OverviewData, "generated" | "vault">;
    const rows = overviewDocumentRows(data, 6);
    expect(rows.find((r) => r.kind === "Generated")?.href).toBe("/documents/generated/g1");
    expect(rows.find((r) => r.kind === "Vault")?.href).toBe("/documents/vault/v1");
    expect(rows.find((r) => r.kind === "Generated")?.sub).toBe("Letter");
  });

  it("is empty when both sources are null", () => {
    expect(overviewDocumentRows({ generated: null, vault: null } as unknown as Pick<OverviewData, "generated" | "vault">, 6)).toEqual([]);
  });

  it("says Not sorted for a vault file without a category", () => {
    const data = {
      generated: null,
      vault: [{ id: "v1", fileName: "B.pdf", category: null, pipelineStatus: "QUEUED", financialStatus: null, createdAt: day(2) }],
    } as unknown as Pick<OverviewData, "generated" | "vault">;
    expect(overviewDocumentRows(data, 6)[0].sub).toBe("Not sorted");
  });
});

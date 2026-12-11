import { describe, expect, it } from "vitest";
import { buildVaultWhere } from "./vault-list-where";

describe("buildVaultWhere", () => {
  it("always hides deleted documents and older versions", () => {
    expect(buildVaultWhere({ status: "all" })).toEqual({ deletedAt: null, isLatest: true, AND: [] });
  });

  it("filters the queue by its status group", () => {
    const where = buildVaultWhere({ status: "failed" });
    expect(where.AND).toEqual([{ processingDocument: { is: { pipelineStatus: { in: ["FAILED_RETRYABLE", "FAILED_PERMANENT", "DEAD_LETTER"] } } } }]);
  });

  it("finds a document with no processing record in the state it is listed in", () => {
    // Such a document is listed (and opens) as pending review, so the filter must include it too.
    expect(buildVaultWhere({ status: "review" }).AND).toEqual([
      { OR: [{ processingDocument: { is: { pipelineStatus: { in: ["EXTRACTION_DONE"] } } } }, { processingDocument: { is: null } }] },
      { OR: [{ financialExtraction: { is: null } }, { financialExtraction: { is: { reviewStatus: { not: "APPROVED" } } } }] },
    ]);
    expect(JSON.stringify(buildVaultWhere({ status: "queued" }).AND)).not.toContain('"is":null');
  });

  it("matches duplicates by their suspected flag", () => {
    expect(buildVaultWhere({ status: "duplicates" }).AND).toEqual([
      { processingDocument: { is: { duplicateStatus: "SUSPECTED" } } },
    ]);
  });

  it("filters the approved tile by an approved financial reading", () => {
    expect(buildVaultWhere({ status: "approved" }).AND).toEqual([{ financialExtraction: { is: { reviewStatus: "APPROVED" } } }]);
  });

  it("does not search page text or file names for an ID number", () => {
    const clauses = buildVaultWhere({ status: "all", q: "S8812345D" }).AND as unknown[];
    // Neither page text nor the file name (shown masked) may confirm a number is on file: the search matches nothing.
    expect(clauses).toEqual([{ OR: [{ id: { in: [] } }] }]);
  });

  it("searches file names and page text, ignoring case, and trims the term", () => {
    const clauses = buildVaultWhere({ status: "all", q: "  two years " }).AND as unknown[];
    expect(clauses).toEqual([
      {
        OR: [
          { fileName: { contains: "two years", mode: "insensitive" } },
          { originalFileName: { contains: "two years", mode: "insensitive" } },
          { processingDocument: { is: { pages: { some: { text: { contains: "two years", mode: "insensitive" } } } } } },
        ],
      },
    ]);
  });

  it("adds category, company and tag filters", () => {
    const where = buildVaultWhere({ status: "all", category: "PAYROLL", companyId: "c1", tagId: "t1" });
    expect(where.AND).toEqual([
      { category: "PAYROLL" },
      { companyId: "c1" },
      { processingDocument: { is: { documentTags: { some: { tagId: "t1" } } } } },
    ]);
  });
});

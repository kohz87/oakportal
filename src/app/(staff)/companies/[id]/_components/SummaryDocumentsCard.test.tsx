import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SummaryDocumentsCard } from "./SummaryDocumentsCard";
import type { OverviewData } from "./load-overview-data";

// A card with one vault file in the given pipeline state.
function render(pipelineStatus: string, financialStatus: string | null) {
  const data = {
    generated: [],
    vault: [{ id: "v1", fileName: "Accounts.pdf", category: null, createdAt: new Date("2026-12-01"), pipelineStatus, financialStatus }],
  } as unknown as OverviewData;
  return renderToStaticMarkup(<SummaryDocumentsCard companyId="c1" data={data} />);
}

describe("SummaryDocumentsCard", () => {
  it("shows an approved extracted file as Approved, not Pending review", () => {
    const html = render("EXTRACTION_DONE", "APPROVED");
    expect(html).toContain("Approved");
    expect(html).not.toContain("Pending review");
  });

  it("shows a split file as Split, not Processing", () => {
    const html = render("SPLIT_DONE", null);
    expect(html).toContain("Split");
    expect(html).not.toContain("Processing");
  });
});

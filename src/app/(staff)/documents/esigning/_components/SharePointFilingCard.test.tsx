import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("./FilingRowButtons", () => ({ FilingRowButtons: (props: { canClose: boolean }) => <span>{props.canClose ? "retry-and-close" : "retry-only"}</span> }));

import type { FilingListRow } from "@/server/sharepoint/filing/list-sharepoint-filings";
import { SharePointFilingCard } from "./SharePointFilingCard";

const row = (patch: Partial<FilingListRow>): FilingListRow => ({
  id: "f1", envelopeId: "e1", generatedDocumentId: null, documentTitle: "Share transfer", companyName: "ZZ Test Pte. Ltd.", destination: "Company folder",
  status: "PENDING", attempts: 0, nextTryAt: null, error: null, ...patch,
});

describe("SharePointFilingCard", () => {
  it("shows nothing when every copy is filed", () => {
    expect(renderToStaticMarkup(<SharePointFilingCard rows={[]} canEdit />)).toBe("");
  });

  it("says each status in words, never as a code, and gives buttons only to stuck rows for an editor", () => {
    const rows = [row({ id: "a", status: "PENDING" }), row({ id: "b", status: "FAILED_RETRYABLE", error: "SharePoint is busy" }), row({ id: "c", status: "REVIEW_REQUIRED" }), row({ id: "d", status: "FAILED_PERMANENT" })];
    const html = renderToStaticMarkup(<SharePointFilingCard rows={rows} canEdit />);
    for (const text of ["Waiting to be filed", "Will try again", "Needs a person", "Gave up", "SharePoint is busy"]) expect(html).toContain(text);
    expect(html).not.toMatch(/PENDING|FAILED_|REVIEW_REQUIRED/);
    expect((html.match(/retry-and-close/g) ?? []).length).toBe(2);
    expect((html.match(/retry-only/g) ?? []).length).toBe(1);
    expect(renderToStaticMarkup(<SharePointFilingCard rows={rows} canEdit={false} />)).not.toContain("retry");
  });

  it("says how many more filings are open than the list shows", () => {
    expect(renderToStaticMarkup(<SharePointFilingCard rows={[row({})]} canEdit more={3} />)).toContain("and 3 more");
    expect(renderToStaticMarkup(<SharePointFilingCard rows={[row({})]} canEdit />)).not.toContain("more");
  });
});

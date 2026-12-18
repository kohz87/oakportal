import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PickerHit } from "@/server/sharepoint/picker/search-picker-folder";
import { SharePointSearchResults, type SharePointSearchResultsProps } from "./SharePointSearchResults";

const hits: PickerHit[] = [
  { id: "item-1", name: "Deed.pdf", size: 1200, folderName: null },
  { id: "item-2", name: "Old deed.pdf", size: 900, folderName: "Old" },
];

function render(overrides: Partial<SharePointSearchResultsProps>): string {
  return renderToStaticMarkup(
    <SharePointSearchResults
      status="done"
      hits={hits}
      truncated={false}
      problem=""
      total={2}
      page={1}
      pageSize={10}
      onPage={() => undefined}
      addedSourceIds={new Set()}
      busy={false}
      previewHref={(id) => "/documents/esigning/new/sharepoint-file?itemId=" + id}
      onAdd={() => undefined}
      {...overrides}
    />,
  );
}

// The four states of a SharePoint search and what a hit shows.
describe("SharePointSearchResults", () => {
  it("shows a status line while the search runs", () => {
    expect(render({ status: "loading", hits: [] })).toContain("Searching SharePoint…");
  });

  it("shows the failure in plain words as an alert", () => {
    const html = render({ status: "failed", hits: [], problem: "SharePoint could not be searched. Try again." });
    expect(html).toContain('role="alert"');
    expect(html).toContain("SharePoint could not be searched. Try again.");
  });

  it("says when nothing matches", () => {
    const html = render({ hits: [] });
    expect(html).toContain("No PDF matches");
    expect(html).toContain("Try another word, or open a folder.");
  });

  it("offers Add for a match, Added for one already in the envelope, and a pager past ten", () => {
    const html = render({ addedSourceIds: new Set(["item-2"]), total: 12 });
    expect(html.match(/>Added</g)).toHaveLength(1);
    expect(html.match(/>Add</g)).toHaveLength(1);
    expect(html).toContain("1-10 of 12 files");
    expect(html).not.toContain('type="checkbox"');
  });

  it("shows each hit with its folder, a preview in a new tab, and the truncation note", () => {
    const html = render({ truncated: true });
    expect(html).toContain("In this folder");
    expect(html).toContain("in Old");
    expect(html).toContain('target="_blank"');
    expect(html).toContain('aria-label="Preview Old deed.pdf in a new tab"');
    expect(html).toContain("Only the first matches are shown. Type more to narrow them.");
  });

  it("keeps the last results, dimmed, while the next page is searched", () => {
    const html = render({ status: "loading" });
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("Old deed.pdf");
    // What is dimmed belongs to the search before: it cannot be added.
    expect(html.match(/<button[^>]*disabled=""[^>]*>(<[^>]+>)*Add</g)).toHaveLength(2);
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { LibraryHit } from "@/server/sharepoint/library-folder-types";
import { LibraryFolderResults } from "./LibraryFolderResults";
import type { LibrarySearch } from "./use-library-search";

// The four states of a folder search, and the path each folder is shown with.
function render(overrides: Partial<LibrarySearch>): string {
  const hit: LibraryHit = { id: "f1", name: "ZZ UX TEST Kopi", linkable: true, linked: false, path: "ZZ Shared – Documents / 0. ZZ Client Files" };
  const search: LibrarySearch = {
    query: "kopi",
    setQuery: () => undefined,
    active: true,
    status: "done",
    hits: [hit],
    total: 1,
    page: 1,
    pageSize: 10,
    truncated: false,
    problem: "",
    setPage: () => undefined,
    ...overrides,
  };
  return renderToStaticMarkup(<LibraryFolderResults search={search} pending={false} onOpen={() => undefined} onLink={() => undefined} />);
}

describe("LibraryFolderResults", () => {
  it("says it is searching while the search runs", () => {
    expect(render({ status: "loading", hits: [] })).toContain("Searching SharePoint…");
  });

  it("shows the failure in plain words", () => {
    const html = render({ status: "failed", hits: [], problem: "SharePoint could not be searched. Try again." });
    expect(html).toContain('role="alert"');
    expect(html).toContain("SharePoint could not be searched. Try again.");
  });

  it("says when no folder matches", () => {
    const html = render({ hits: [], total: 0 });
    expect(html).toContain("No folder matches");
    expect(html).toContain("Try another word.");
  });

  it("shows each folder with its path", () => {
    const html = render({});
    expect(html).toContain("ZZ UX TEST Kopi");
    expect(html).toContain("ZZ Shared – Documents / 0. ZZ Client Files");
  });

  it("cannot link a result of the search before while the next one runs", () => {
    expect(render({})).not.toMatch(/<button[^>]*disabled=""[^>]*aria-label="Link |<button[^>]*aria-label="Link [^>]*disabled=""/);
    expect(render({ status: "loading" })).toMatch(/<button[^>]*disabled=""[^>]*aria-label="Link |<button[^>]*aria-label="Link [^>]*disabled=""/);
  });
});

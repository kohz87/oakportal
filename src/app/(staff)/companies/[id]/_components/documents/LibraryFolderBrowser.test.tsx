import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { LibraryListing } from "@/server/sharepoint/library-folder-types";
import { LibraryFolderBrowser } from "./LibraryFolderBrowser";
import type { LibraryFolders } from "./use-library-folders";

// The folder being browsed: its path, its rows, its pages, the empty and failed states, and the new-folder box. A made-up folder of 23 when count
// is 23; the listing holds the first ten of them, as the server does.
function render(count: number, overrides: Partial<LibraryFolders> = {}): string {
  const trail = [
    { id: "root", name: "ZZ Shared – Documents", plain: true },
    { id: "clients", name: "0. ZZ Client Files" },
  ];
  const listing: LibraryListing = {
    trail,
    folder: { id: "clients", name: "0. ZZ Client Files" },
    folders: Array.from({ length: Math.min(count, 10) }, (_, index) => ({
      id: "f" + (index + 1),
      name: "ZZ UX TEST Folder " + String(index + 1).padStart(2, "0"),
      linkable: true,
      linked: false,
    })),
    total: count,
    page: 1,
    pageSize: 10,
    truncated: false,
  };
  const folders: LibraryFolders = {
    status: "done",
    listing,
    trail,
    problem: "",
    open: () => undefined,
    jump: () => undefined,
    show: () => undefined,
    setPage: () => undefined,
    retry: () => undefined,
    ...overrides,
  };
  return renderToStaticMarkup(<LibraryFolderBrowser folders={folders} pending={false} primaryCreate={false} onLink={() => undefined} onCreate={() => undefined} />);
}

describe("LibraryFolderBrowser", () => {
  it("shows the path, the folders and the new-folder box", () => {
    const html = render(3);
    expect(html).toContain('aria-label="Folder path"');
    expect(html).toContain("ZZ UX TEST Folder 01");
    expect(html).toContain("New folder in 0. ZZ Client Files");
    expect(html).toContain("Create and link");
  });

  it("pages a long list", () => {
    expect(render(23)).toContain("1-10 of 23 folders");
  });

  it("says when a folder has no folders in it", () => {
    expect(render(0)).toContain("No folders here.");
  });

  it("keeps the path and offers Try again when the read fails", () => {
    const html = render(0, { status: "failed", listing: null, problem: "SharePoint could not be reached. Try again." });
    expect(html).toContain('aria-label="Folder path"');
    expect(html).toContain("ZZ Shared – Documents");
    expect(html).toContain('role="alert"');
    expect(html).toContain("Try again");
  });

  it("keeps the folders, the pager and the name box while the next folder loads, with Create and link off", () => {
    const html = render(23, { status: "loading" });
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("ZZ UX TEST Folder 01");
    expect(html).toContain("1-10 of 23 folders");
    expect(html).toContain("Looking in SharePoint…");
    expect(html).toMatch(/<button[^>]*(?<!aria-)disabled=""[^>]*>(<[^>]+>)*Create and link/);
  });
});

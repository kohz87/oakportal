import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LibraryFolderRow } from "./LibraryFolderRow";

const folder = { id: "f1", name: "ZZ UX TEST Kopi", linkable: true, linked: false };

// A folder row: Open always, then Link, Linked or nothing depending on the folder.
describe("LibraryFolderRow", () => {
  it("offers Open and Link", () => {
    const html = renderToStaticMarkup(<LibraryFolderRow folder={folder} pending={false} onOpen={() => undefined} onLink={() => undefined} />);
    expect(html).toContain('aria-label="Open ZZ UX TEST Kopi"');
    expect(html).toContain('aria-label="Link ZZ UX TEST Kopi"');
  });

  it("shows Linked, disabled, for the company's own folder", () => {
    const html = renderToStaticMarkup(
      <LibraryFolderRow folder={{ ...folder, linked: true }} pending={false} onOpen={() => undefined} onLink={() => undefined} />,
    );
    expect(html).toMatch(/<button[^>]*disabled[^>]*>(<[^>]+>)*Linked/);
    expect(html).not.toContain("Link ZZ UX TEST Kopi");
  });

  it("has no Link for a folder that cannot be linked", () => {
    const html = renderToStaticMarkup(
      <LibraryFolderRow folder={{ ...folder, linkable: false }} pending={false} onOpen={() => undefined} onLink={() => undefined} />,
    );
    expect(html).not.toContain("Link ZZ UX TEST Kopi");
    expect(html).toContain('aria-label="Open ZZ UX TEST Kopi"');
  });
});

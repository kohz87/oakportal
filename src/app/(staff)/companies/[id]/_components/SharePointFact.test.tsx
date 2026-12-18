import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SharePointFact } from "./SharePointFact";

vi.mock("next/link", () => ({
  default: (props: { href: string; className?: string; "aria-label"?: string; children?: unknown }) => (
    <a href={props.href} className={props.className} aria-label={props["aria-label"]}>
      {props.children as string}
    </a>
  ),
}));

const folder = { folderName: "ZZ UX TEST Folder", folderWebUrl: "https://firm.sharepoint.example/Clients/ZZ" };

describe("SharePointFact", () => {
  it("opens an https folder in a new tab while SharePoint is on", () => {
    const html = renderToStaticMarkup(<SharePointFact companyId="c1" folder={folder} sharePointOn />);
    expect(html).toContain('href="https://firm.sharepoint.example/Clients/ZZ"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("shows the name, not a SharePoint link, while SharePoint is off, with a chevron to Documents", () => {
    const html = renderToStaticMarkup(<SharePointFact companyId="c1" folder={folder} sharePointOn={false} />);
    expect(html).toContain("ZZ UX TEST Folder");
    expect(html).not.toContain("sharepoint.example");
    expect(html).toMatch(/<a href="[^"]*\?tab=documents"[^>]*><span class="clip"[^>]*>ZZ UX TEST Folder<\/span><svg/);
  });

  it("never links out to a stored address that is not https", () => {
    for (const folderWebUrl of ["http://firm.sharepoint.example/Clients/ZZ", "javascript:alert(1)"]) {
      const html = renderToStaticMarkup(<SharePointFact companyId="c1" folder={{ folderName: "ZZ", folderWebUrl }} sharePointOn />);
      expect(html).not.toContain("sharepoint.example");
      expect(html).not.toContain("javascript:");
      expect(html).not.toContain('target="_blank"');
    }
  });

  it("says Not linked, with a chevron to Documents, when no folder is linked", () => {
    const html = renderToStaticMarkup(<SharePointFact companyId="c1" folder={null} sharePointOn />);
    expect(html).toContain("Not linked");
    expect(html).toContain("?tab=documents");
    // The whole value and arrow is one link, not the arrow alone.
    expect(html).toMatch(/<a href="[^"]*\?tab=documents"[^>]*><span>Not linked<\/span><svg/);
  });
});

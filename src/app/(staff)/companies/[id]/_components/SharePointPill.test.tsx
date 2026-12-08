import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SharePointPill } from "./SharePointPill";

describe("SharePointPill", () => {
  it("opens the folder in a new tab when the address is https", () => {
    const html = renderToStaticMarkup(<SharePointPill folderUrl="https://firm.sharepoint.example/Clients/ZZ%20Test" />);
    expect(html).toContain('href="https://firm.sharepoint.example/Clients/ZZ%20Test"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("SharePoint folder linked");
  });

  it("is a plain pill without an address", () => {
    const html = renderToStaticMarkup(<SharePointPill folderUrl={null} />);
    expect(html).not.toContain("<a ");
    expect(html).toContain("SharePoint folder linked");
  });
});

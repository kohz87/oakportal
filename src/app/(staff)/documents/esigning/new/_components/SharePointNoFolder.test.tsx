import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SharePointNoFolder } from "./SharePointNoFolder";

vi.mock("../../../../companies/[id]/_components/documents/LinkFolderButton", () => ({
  LinkFolderButton: ({ label }: { label: string }) => <button type="button">{label}</button>,
}));

describe("SharePointNoFolder", () => {
  it("offers Link a folder as a calm status notice when the person may link one", () => {
    const html = renderToStaticMarkup(<SharePointNoFolder companyId="c1" canLinkFolder onLinked={() => undefined} />);
    expect(html).toContain("No SharePoint folder linked yet");
    expect(html).toContain('role="status"');
    expect(html).toContain("Link a folder");
    expect(html).not.toContain('role="alert"');
    expect(html).not.toContain("form-error");
  });

  it("says who can link a folder, with no button, when the person may not", () => {
    const html = renderToStaticMarkup(<SharePointNoFolder companyId="c1" canLinkFolder={false} onLinked={() => undefined} />);
    expect(html).toContain("Ask someone who can edit companies");
    expect(html).not.toContain("<button");
    // Roles can be edited, so none is named.
    expect(html).not.toMatch(/Admin|Manager/);
  });

  it("centres the button under the centred sentence", () => {
    const html = renderToStaticMarkup(<SharePointNoFolder companyId="c1" canLinkFolder onLinked={() => undefined} />);
    expect(html).toMatch(/^<div class="stack esg-no-folder">.*<div class="acts"><button/);
    const styles = readFileSync("src/styles/esigning.css", "utf8");
    expect(styles).toContain(".esg-no-folder > .acts { justify-content: center;");
    // The sentence gives up its bottom padding only when a button follows it.
    expect(styles).toContain(".esg-no-folder:has(> .acts) > [role=status] > .empty { padding-bottom: 0; }");
    expect(styles).not.toContain(".esg-no-folder > [role=status] > .empty");
  });
});

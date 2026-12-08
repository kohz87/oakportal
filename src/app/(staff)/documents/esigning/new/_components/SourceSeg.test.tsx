import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SourceSeg } from "./SourceSeg";

const sharePointTab = (html: string) => /<button[^>]*>SharePoint<\/button>/.exec(html)![0];

describe("SourceSeg", () => {
  it("disables the SharePoint tab, with the reason, while SharePoint is switched off", () => {
    const tab = sharePointTab(renderToStaticMarkup(<SourceSeg value="vault" onChange={() => undefined} sharePointOn={false} />));
    expect(tab).toContain("disabled");
    expect(tab).toContain("SharePoint is switched off");
  });

  it("lets the SharePoint tab be used once it is switched on", () => {
    const tab = sharePointTab(renderToStaticMarkup(<SourceSeg value="vault" onChange={() => undefined} sharePointOn />));
    expect(tab).not.toContain("disabled");
  });
});
